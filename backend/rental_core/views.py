import json
import uuid
import datetime
import hashlib
import hmac
import re

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.conf import settings
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import BlacklistedToken, OutstandingToken

from .models import UserProfile
from .utils import cnn_verify, ear_detector, phone_detector, otp_service
from .utils.imagekit_service import get_authentication_parameters, upload_to_imagekit

from .document_store import Collection

cars_collection = Collection('cars')
bookings_collection = Collection('bookings')
safety_logs_collection = Collection('safety_logs')
aadhaar_collection = Collection('aadhaar_records')
users_collection = Collection('users')

DL_NUMBER_REGEX_INDIA = re.compile(r'^[A-Z]{2}[ -]?[0-9]{2}[ -]?[0-9]{4}[ -]?[0-9]{7}$')


def _json_body(request):
    try:
        return json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return None


def _public_user(user):
    if isinstance(user, User):
        profile, _ = UserProfile.objects.get_or_create(user=user)
        return {
            "id": str(user.id),
            "name": user.get_full_name() or user.username,
            "email": user.email,
            "phone": profile.phone_number,
            "aadhaar_last4": profile.aadhaar_last4,
            "is_verified": profile.is_verified,
            "profile_pic_url": profile.profile_pic_url,
            "is_admin": profile.is_admin or user.is_staff or user.is_superuser,
        }

    return {
        "id": user.get("id"),
        "name": user.get("name"),
        "email": user.get("email"),
    }


def _send_booking_otp(email, otp, booking_id):
    if not email:
        return False

    return bool(send_mail(
        subject="AeroDrive - Your Car Access OTP",
        message=f"Your OTP to unlock booking {booking_id} is: {otp}",
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[email],
        fail_silently=True,
    ))


def _auth_user(request):
    auth_result = JWTAuthentication().authenticate(request)
    return auth_result[0] if auth_result else None


def _require_admin(request):
    user = _auth_user(request)
    if not user:
        return None, JsonResponse({"error": "Authentication required"}, status=401)
    profile, _ = UserProfile.objects.get_or_create(user=user)
    if not (profile.is_admin or user.is_staff or user.is_superuser):
        return None, JsonResponse({"error": "Admin access required"}, status=403)
    return user, None


def _tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


def _parse_expiry(value):
    if not value:
        return None
    parsed = datetime.datetime.fromisoformat(value)
    if timezone.is_naive(parsed):
        parsed = timezone.make_aware(parsed, timezone.get_current_timezone())
    return parsed


def _otp_hash(otp: str, booking_id: str) -> str:
    """Hash OTP with a server-side secret + booking id context."""
    secret = getattr(settings, 'SECRET_KEY', '') or ''
    msg = f"{booking_id}:{otp}".encode('utf-8')
    return hmac.new(secret.encode('utf-8'), msg, hashlib.sha256).hexdigest()


def _booking_otp_is_valid(booking, otp):
    expires_at = _parse_expiry(booking.get("booking_otp_expires_at") or booking.get("otp_expires_at"))
    if expires_at and expires_at < timezone.now():
        return False, "OTP expired"

    # New format (preferred): hash stored
    expected_hash = booking.get("booking_otp_hash")
    if expected_hash:
        calc = _otp_hash(str(otp or ''), booking.get('id') or '')
        if calc != expected_hash:
            return False, "Invalid OTP"
        return True, ""

    # Backwards-compatible: plain OTP stored
    expected_otp = booking.get("booking_otp") or booking.get("otp_code")
    if not expected_otp or str(otp) != str(expected_otp):
        return False, "Invalid OTP"

    return True, ""


def _release_car_for_booking(booking):
    if not booking:
        return
    car_id = booking.get("car_id")
    booking_id = booking.get("id")
    cars_collection.update_one(
        {"id": car_id, "reserved_booking": booking_id},
        {"$set": {"availability": True}, "$unset": {"reserved_by": "", "reserved_booking": ""}},
    )


@csrf_exempt
def register_user(request):
    if request.method != 'POST':
        return JsonResponse({"error": "Method not allowed"}, status=405)

    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    name = (data.get('name') or '').strip()
    email = (data.get('email') or '').strip().lower()
    phone = (data.get('phone') or '').strip()
    password = data.get('password') or ''

    if not name or not email or not phone or len(password) < 6:
        return JsonResponse({"error": "Name, email, phone and 6+ character password are required"}, status=400)

    if User.objects.filter(email=email).exists():
        return JsonResponse({"error": "Email already registered"}, status=400)

    user = User.objects.create_user(
        username=email,
        email=email,
        password=password,
        first_name=name,
    )
    UserProfile.objects.create(user=user, phone_number=phone)
    tokens = _tokens_for_user(user)
    return JsonResponse({"success": True, "user": _public_user(user), **tokens})


@csrf_exempt
def login_user(request):
    if request.method != 'POST':
        return JsonResponse({"error": "Method not allowed"}, status=405)

    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    email = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''
    user = authenticate(username=email, password=password)

    if not user:
        return JsonResponse({"error": "Invalid email or password"}, status=400)

    tokens = _tokens_for_user(user)
    return JsonResponse({"success": True, "user": _public_user(user), **tokens})


@csrf_exempt
def logout_user(request):
    if request.method != 'POST':
        return JsonResponse({"error": "Method not allowed"}, status=405)

    data = _json_body(request)
    refresh = (data or {}).get("refresh")
    if refresh:
        try:
            RefreshToken(refresh).blacklist()
        except Exception:
            pass
    return JsonResponse({"success": True})


def current_user(request):
    user = _auth_user(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)
    return JsonResponse({"user": _public_user(user)})


def imagekit_auth(request):
    return JsonResponse({'error': 'Direct upload signing is disabled. Use the authenticated /api/imagekit/upload/ endpoint.'}, status=410)


@csrf_exempt
def upload_image(request):
    if request.method != 'POST':
        return JsonResponse({"error": "Method not allowed"}, status=405)

    user = _auth_user(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)

    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    image_b64 = data.get("image_b64")
    folder = data.get("folder") or "/aerodrive/uploads"
    file_name = data.get("file_name") or f"{uuid.uuid4().hex}.jpg"
    from .utils.upload_validation import UploadValidationError
    try:
        # Store in a fixed application folder with a server-generated name.
        url = upload_to_imagekit(image_b64, file_name=f"{uuid.uuid4().hex}.jpg", folder="/aerodrive/uploads")
    except UploadValidationError as error:
        return JsonResponse({"error": str(error)}, status=error.status)
    except RuntimeError:
        return JsonResponse({"error": "Image storage is not configured. Contact the administrator."}, status=503)
    except Exception:
        return JsonResponse({"error": "Image storage is temporarily unavailable. Please retry."}, status=502)
    return JsonResponse({"url": url})


def get_cars(request):
    cars = list(cars_collection.find({}, {'_id': 0}))
    for c in cars:
        # Generate ImageKit URL manually
        ik_url = c.get('image_url', '')
        if ik_url and not ik_url.startswith('http'):
             endpoint = getattr(settings, 'IMAGEKIT_URL_ENDPOINT', '')
             if endpoint and not endpoint.endswith('/'): endpoint += '/'
             c['image_url'] = endpoint + ik_url
    return JsonResponse(cars, safe=False)


@csrf_exempt
def book_car(request):
    """Initiates booking and sends OTP for confirmation"""
    if request.method == 'POST':
        user = _auth_user(request)
        if not user:
            return JsonResponse({"error": "Authentication required"}, status=401)

        data = _json_body(request)
        if data is None:
            return JsonResponse({"error": "Invalid JSON"}, status=400)
        user_id = str(user.id)
        user_email = user.email
        car_id = data.get('car_id')
        start_date = data.get('start_date')
        end_date = data.get('end_date')
        distance = data.get('distance', 100)
        if not re.fullmatch(r'[0-9]{1,9}', str(distance)):
            return JsonResponse({"error": "Enter a non-negative whole number of miles"}, status=400)
        distance = int(distance)

        if not start_date or not end_date:
            return JsonResponse({"error": "Start date and end date are required"}, status=400)
        
        try:
            d1 = datetime.date.fromisoformat(start_date)
            d2 = datetime.date.fromisoformat(end_date)
        except (TypeError, ValueError):
            return JsonResponse({"error": "Enter valid pickup and return dates"}, status=400)
        if d1 < timezone.localdate():
            return JsonResponse({"error": "Pickup date cannot be in the past"}, status=400)
        if d2 < d1:
            return JsonResponse({"error": "Return date must be on or after pickup"}, status=400)
        start_date, end_date = d1.isoformat(), d2.isoformat()
        days = max(1, (d2 - d1).days)

        with transaction.atomic():
            car = cars_collection.lock_one({'id': car_id})
            if not car:
                return JsonResponse({"error": "Car not found"}, status=404)
            if car.get('servicing') or not car.get('availability', True):
                return JsonResponse({"error": "Car is not available"}, status=409)
            if bookings_collection.exists({
                "car_id": car_id,
                "status__in": ["pending", "reserved", "active", "servicing"],
                "start_date__lte": end_date,
                "end_date__gte": start_date,
            }):
                return JsonResponse({"error": "This car is already booked for one or more of these dates."}, status=409)

            total_cost = (car.get('price_per_day', 0) * days) + (distance * 10)

            booking_id = str(uuid.uuid4())
            otp = otp_service.generate_otp()

            # SAFETY: 5-minute expiry (instead of 24h)
            otp_expires_at = timezone.now() + datetime.timedelta(minutes=5)

            booking = {
                "id": booking_id,
                "user_id": user_id,
                "user_email": user_email,
                "car_id": car_id,
                "car_make": car['make'],
                "car_model": car['model'],
                "car_image": car['image_url'],
                "start_date": start_date,
                "end_date": end_date,
                "estimated_distance": distance,
                "total_cost": total_cost,
                "status": "pending",
                "access_granted": False,
                # store only hashed OTP going forward
                "booking_otp_hash": _otp_hash(otp, booking_id),
                "booking_otp_expires_at": otp_expires_at.isoformat(),
                "otp_verified": False,
                "identity_verified": False,
                "driver_license_url": "",
                "driver_selfie_url": "",
            }

            bookings_collection.insert_one(booking)

        otp_service.send_mock_sms("+91 98765 43210", otp)
        email_sent = _send_booking_otp(user_email, otp, booking_id)

        return JsonResponse({
            "booking_id": booking_id,
            "total_cost": total_cost,
            "days": days,
            "distance": distance,
            "message": "Reservation saved",
            "otp_sent_to": user_email if email_sent else None
        })


@csrf_exempt
def resend_pickup_code(request, booking_id):
    if request.method != 'POST':
        return JsonResponse({"error": "Method not allowed"}, status=405)
    user = _auth_user(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)
    owner = {"id": booking_id, "user_id": str(user.id)}
    booking = bookings_collection.find_one(owner)
    if not booking:
        return JsonResponse({"error": "Booking not found"}, status=404)
    if booking["status"] not in ("pending", "reserved") or booking.get("otp_verified"):
        return JsonResponse({"error": "This reservation cannot receive a new pickup code"}, status=409)

    now = timezone.now()
    expiry = _parse_expiry(booking.get("booking_otp_expires_at"))
    if expiry and expiry - now > datetime.timedelta(minutes=4):
        return JsonResponse({"error": "Wait a minute before requesting another code"}, status=429)

    otp = otp_service.generate_otp()
    updated = bookings_collection.find_one_and_update(
        {**owner, "status": booking["status"], "otp_verified": booking.get("otp_verified"),
         "booking_otp_expires_at": booking.get("booking_otp_expires_at")},
        {"$set": {"booking_otp_hash": _otp_hash(otp, booking_id),
                  "booking_otp_expires_at": (now + datetime.timedelta(minutes=5)).isoformat()}},
    )
    if not updated:
        return JsonResponse({"error": "Reservation changed. Refresh and try again."}, status=409)
    if not _send_booking_otp(user.email, otp, booking_id):
        return JsonResponse({"error": "The code could not be emailed. Try again in a minute."}, status=503)
    return JsonResponse({"sent": True})


@csrf_exempt
def verify_otp(request):
    """Verifies OTP and confirms the reservation"""
    if request.method == 'POST':
        user = _auth_user(request)
        if not user:
            return JsonResponse({'error': 'Authentication required'}, status=401)
        data = _json_body(request)
        if data is None:
            return JsonResponse({"error": "Invalid JSON"}, status=400)
        booking_id = data.get('booking_id')
        otp = data.get('otp')
        action = data.get('action', 'confirm_booking') 
        
        booking = bookings_collection.find_one({"id": booking_id, "user_id": str(user.id)})
        if not booking:
            return JsonResponse({"error": "Booking not found"}, status=404)

        if booking["status"] not in ("pending", "reserved"):
            return JsonResponse({"error": "This reservation is no longer awaiting pickup"}, status=409)
        if action == 'confirm_booking' and booking.get('otp_verified'):
            return JsonResponse({"success": True, "bill": booking.get('total_cost')})

        valid, error = _booking_otp_is_valid(booking, otp)
        if not valid:
            return JsonResponse({"error": error}, status=400)
        
        if action == 'confirm_booking':
            bookings_collection.update_one({"id": booking_id}, {"$set": {"otp_verified": True}})
            return JsonResponse({
                "success": True,
                "message": "Ride Confirmed and Billed.",
                "bill": booking.get('total_cost')
            })
        elif action == 'unlock':
            bookings_collection.update_one({"id": booking_id}, {"$set": {"access_granted": True, "otp_verified": True}})
            return JsonResponse({
                "access_granted": True, 
                "car_unlock_token": f"AE-{uuid.uuid4().hex[:4].upper()}-XK"
            })


def get_reservations(request, user_id):
    user = _auth_user(request)
    if not user or str(user.id) != str(user_id):
        return JsonResponse({"error": "Authentication required"}, status=401)
    bookings = list(bookings_collection.find({"user_id": str(user_id)}, {'_id': 0}).sort('_id', -1))
    return JsonResponse(bookings, safe=False)


def get_booking(request, booking_id):
    user = _auth_user(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)

    booking = bookings_collection.find_one({"id": booking_id, "user_id": str(user.id)})
    if not booking:
        return JsonResponse({"error": "Booking not found"}, status=404)
    return JsonResponse(booking)


def admin_bookings(request):
    _, error = _require_admin(request)
    if error:
        return error

    bookings = list(bookings_collection.find({}, {"_id": 0}).sort('start_date', -1))
    enriched = []
    for booking in bookings:
        user_info = None
        try:
            user_obj = User.objects.get(id=int(booking.get("user_id")))
            profile, _ = UserProfile.objects.get_or_create(user=user_obj)
            user_info = {
                "id": str(user_obj.id),
                "name": user_obj.get_full_name() or user_obj.username,
                "email": user_obj.email,
                "phone": profile.phone_number,
                "is_verified": profile.is_verified,
                "profile_pic_url": profile.profile_pic_url,
                "driver_license_url": profile.driver_license_url,
                "driver_selfie_url": profile.driver_selfie_url,
            }
        except Exception:
            user_info = {
                "id": booking.get("user_id"),
                "email": booking.get("user_email"),
            }

        booking["user"] = user_info
        enriched.append(booking)

    return JsonResponse(enriched, safe=False)


@csrf_exempt
def admin_update_booking(request, booking_id):
    if request.method not in ("POST", "PATCH"):
        return JsonResponse({"error": "Method not allowed"}, status=405)

    _, error = _require_admin(request)
    if error:
        return error

    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    booking = bookings_collection.find_one({"id": booking_id})
    if not booking:
        return JsonResponse({"error": "Booking not found"}, status=404)

    updates = {}
    if "status" in data:
        updates["status"] = data.get("status")
    if "damage_reported" in data:
        updates["damage_reported"] = bool(data.get("damage_reported"))
    if "damage_notes" in data:
        updates["damage_notes"] = (data.get("damage_notes") or "").strip()
    if "damage_images" in data:
        updates["damage_images"] = data.get("damage_images") or []
    if "admin_notes" in data:
        updates["admin_notes"] = (data.get("admin_notes") or "").strip()
    if "servicing" in data:
        updates["servicing"] = bool(data.get("servicing"))

    if updates:
        bookings_collection.update_one({"id": booking_id}, {"$set": updates})

    if "car_servicing" in data or "car_availability" in data:
        car_updates = {}
        if "car_servicing" in data:
            car_updates["servicing"] = bool(data.get("car_servicing"))
            if car_updates["servicing"]:
                car_updates["availability"] = False
        if "car_availability" in data:
            car_updates["availability"] = bool(data.get("car_availability"))

        if car_updates:
            car_id = booking.get("car_id")
            cars_collection.update_one({"id": car_id}, {"$set": car_updates})

    return JsonResponse({"success": True})


def admin_cars(request):
    _, error = _require_admin(request)
    if error:
        return error
    cars = list(cars_collection.find({}, {"_id": 0}))
    return JsonResponse(cars, safe=False)


@csrf_exempt
def admin_update_car(request, car_id):
    if request.method not in ("POST", "PATCH"):
        return JsonResponse({"error": "Method not allowed"}, status=405)

    _, error = _require_admin(request)
    if error:
        return error

    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    updates = {}
    if "availability" in data:
        updates["availability"] = bool(data.get("availability"))
    if "servicing" in data:
        updates["servicing"] = bool(data.get("servicing"))
        if updates["servicing"]:
            updates["availability"] = False

    if not updates:
        return JsonResponse({"error": "No updates provided"}, status=400)

    cars_collection.update_one({"id": car_id}, {"$set": updates})
    return JsonResponse({"success": True})


def admin_damage_reports(request):
    _, error = _require_admin(request)
    if error:
        return error
    reports = list(bookings_collection.find({"damage_reported": True}, {"_id": 0}).sort('start_date', -1))
    return JsonResponse(reports, safe=False)


@csrf_exempt
def verify_aadhaar(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        booking_id = data.get('booking_id')
        aadhaar_number = data.get('aadhaar_number')
        selfie_b64 = data.get('selfie_b64')
        
        record = aadhaar_collection.find_one({"aadhaar_number": aadhaar_number})
        if record:
            score = cnn_verify.siamese_cosine_match(record.get('face_image_b64'), selfie_b64)
            if score > 0.88:
                if booking_id:
                    bookings_collection.update_one({"id": booking_id}, {"$set": {"status": "active"}})
                return JsonResponse({
                    "matched": True,
                    "confidence": round(score * 100, 2),
                    "name": record.get('name'),
                    "aadhaar_last4": aadhaar_number[-4:]
                })
            else:
                return JsonResponse({"matched": False, "confidence": round(score * 100, 2)})
        return JsonResponse({"matched": False, "confidence": 0, "error": "Aadhaar not found"})


@csrf_exempt
def verify_documents(request):
    """
    Stage 2: Document + selfie verification.

    Safe mock/stub:
    - Driver license check is a regex validation against an Indian DL number format.
    - Face match remains authoritative via cnn_verify (mock Siamese CNN).

    TODO: Replace the DL regex with a real DL verification provider (DigiLocker / govt API / KYC vendor).
    """
    if request.method != 'POST':
        return JsonResponse({"error": "Method not allowed"}, status=405)

    user = _auth_user(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)

    data = _json_body(request)
    if data is None:
        return JsonResponse({"error": "Invalid JSON"}, status=400)

    booking_id = data.get("booking_id")
    license_url = data.get("license_url")
    selfie_url = data.get("selfie_url")
    otp = data.get("otp")

    # optional field (frontend can add later)
    license_number = (data.get("license_number") or "").strip().upper()

    booking = bookings_collection.find_one({"id": booking_id, "user_id": str(user.id)})
    if not booking:
        return JsonResponse({"error": "Booking not found"}, status=404)

    pickup_filter = {"id": booking_id, "status__in": ["pending", "reserved"]}
    if booking["status"] not in ("pending", "reserved"):
        return JsonResponse({"error": "This reservation is no longer awaiting pickup"}, status=409)

    valid, error = _booking_otp_is_valid(booking, otp)
    if not valid:
        return JsonResponse({"verified": False, "error": error}, status=400)

    # DL check (mock/stub)
    dl_verified = True
    if license_number:
        dl_verified = bool(DL_NUMBER_REGEX_INDIA.match(license_number))

    if not dl_verified:
        return JsonResponse({
            "verified": False,
            "dl_verified": False,
            "error": "Invalid driver license number format",
        }, status=400)

    # Face match (authoritative)
    score = cnn_verify.siamese_cosine_match(license_url, selfie_url)
    confidence = round(score * 100, 2)
    verified = score > 0.88

    if verified:
        activated = bookings_collection.find_one_and_update(
            pickup_filter,
            {"$set": {
                "status": "active",
                "access_granted": True,
                "otp_verified": True,
                "identity_verified": True,
                "driver_license_url": license_url,
                "driver_selfie_url": selfie_url,
                "driver_reference_url": selfie_url,
                "dl_verified": True,
                "driver_license_number": license_number,
            }}
        )
        if not activated:
            return JsonResponse({"error": "This reservation is no longer awaiting pickup"}, status=409)

        profile, _ = UserProfile.objects.get_or_create(user=user)
        profile.driver_license_url = license_url
        profile.driver_selfie_url = selfie_url
        profile.profile_pic_url = selfie_url
        profile.is_verified = True
        profile.save()

    return JsonResponse({
        "verified": verified,
        "dl_verified": True,
        "confidence": confidence,
        "access_granted": verified,
    })


@csrf_exempt
def send_otp(request):
    if request.method == 'POST':
        otp = otp_service.generate_otp()
        otp_service.send_mock_sms("+91 98765 43210", otp)
        return JsonResponse({"sent": True, "masked_phone": "+91 XXXXX X7832"})


@csrf_exempt
def end_ride_otp(request):
    if request.method == 'POST':
        user = _auth_user(request)
        if not user:
            return JsonResponse({'error': 'Authentication required'}, status=401)
        data = _json_body(request)
        if data is None:
            return JsonResponse({"error": "Invalid JSON"}, status=400)
        booking_id = data.get('booking_id')
        otp = otp_service.generate_otp()
        booking = bookings_collection.find_one({"id": booking_id, "user_id": str(user.id)})
        if not booking:
            return JsonResponse({"error": "Booking not found"}, status=404)
        if booking.get("status") != "active" or not booking.get("access_granted"):
            return JsonResponse({"error": "This rental is not active."}, status=409)
        if not send_mail(
            subject="AeroDrive - Your Return Code",
            message=f"Your return code for booking {booking_id} is: {otp}",
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=True,
        ):
            return JsonResponse({"error": "Could not email your return code. Please try again."}, status=503)
        bookings_collection.update_one(
            {"id": booking_id},
            {"$set": {
                "end_ride_otp_hash": _otp_hash(otp, booking_id),
                "end_ride_otp_expires_at": (timezone.now() + datetime.timedelta(minutes=10)).isoformat()
            }}
        )
        return JsonResponse({"sent": True, "message": "OTP sent to confirm ride end"})


@csrf_exempt
def verify_end_ride(request):
    if request.method == 'POST':
        user = _auth_user(request)
        if not user:
            return JsonResponse({'error': 'Authentication required'}, status=401)
        data = _json_body(request)
        if data is None:
            return JsonResponse({"error": "Invalid JSON"}, status=400)
        booking_id = data.get('booking_id')
        otp = data.get('otp')
        booking = bookings_collection.find_one({"id": booking_id, "user_id": str(user.id)})
        if not booking:
            return JsonResponse({"error": "Booking not found"}, status=404)
        if booking.get("status") != "active" or not booking.get("access_granted"):
            return JsonResponse({"error": "This rental is not active."}, status=409)
        expiry = _parse_expiry(booking.get("end_ride_otp_expires_at"))
        expected = booking.get("end_ride_otp_hash")
        if not expected or not expiry or expiry < timezone.now() or not hmac.compare_digest(expected, _otp_hash(str(otp or ""), booking_id)):
            return JsonResponse({"error": "Invalid or expired return code."}, status=400)

        bookings_collection.update_one({"id": booking_id}, {"$set": {"status": "completed"}, "$unset": {"end_ride_otp_hash": "", "end_ride_otp_expires_at": ""}})
        _release_car_for_booking(booking)
        return JsonResponse({"success": True, "message": "Ride completed successfully"})


@csrf_exempt
def cancel_booking(request, booking_id):
    if request.method != 'POST':
        return JsonResponse({"error": "Method not allowed"}, status=405)

    user = _auth_user(request)
    if not user:
        return JsonResponse({"error": "Authentication required"}, status=401)

    booking = bookings_collection.find_one({"id": booking_id, "user_id": str(user.id)})
    if not booking:
        return JsonResponse({"error": "Booking not found"}, status=404)

    with transaction.atomic():
        cars_collection.lock_one({"id": booking.get("car_id")})
        updated = bookings_collection.find_one_and_update(
            {"id": booking_id, "status__in": ["pending", "reserved"]},
            {"$set": {"status": "canceled", "otp_verified": False, "access_granted": False},
             "$unset": {"booking_otp_hash": "", "booking_otp_expires_at": ""}},
        )
        if not updated:
            return JsonResponse({"error": "Only pending or reserved bookings can be canceled."}, status=409)
        _release_car_for_booking(booking)
    return JsonResponse({"success": True, "message": "Booking canceled"})


consecutive_low_frames = 0


@csrf_exempt
def process_drowsiness(request):
    global consecutive_low_frames
    if request.method == 'POST':
        data = json.loads(request.body)
        frame_b64 = data.get('frame_b64')
        user_id = data.get('user_id', 'mockuser_123')
        
        ear = ear_detector.compute_ear(frame_b64)
        
        if ear < 0.22:
            consecutive_low_frames += 1
        else:
            consecutive_low_frames = 0
            
        if consecutive_low_frames >= 3:
            safety_logs_collection.insert_one({"user_id": user_id, "timestamp": datetime.datetime.now().isoformat(), "alert_type": "Drowsiness", "severity": "CRITICAL"})
            return JsonResponse({
                "drowsy": True, 
                "ear": round(ear, 2), 
                "trigger": "BUZZER_ACTIVATE"
            })
        elif consecutive_low_frames > 0:
             safety_logs_collection.insert_one({"user_id": user_id, "timestamp": datetime.datetime.now().isoformat(), "alert_type": "Eye Closure", "severity": "WARNING"})
             return JsonResponse({
                "drowsy": True, 
                "ear": round(ear, 2), 
                "trigger": "WARNING"
            })
        
        return JsonResponse({
            "drowsy": False, 
            "ear": round(ear, 2), 
            "consecutive_low_frames": consecutive_low_frames
        })


@csrf_exempt
def process_phone(request):
    if request.method == 'POST':
        data = json.loads(request.body)
        frame_b64 = data.get('frame_b64')
        user_id = data.get('user_id', 'mockuser_123')
        
        confidence = phone_detector.detect_phone(frame_b64)
        
        if confidence > 0.75:
            safety_logs_collection.insert_one({"user_id": user_id, "timestamp": datetime.datetime.now().isoformat(), "alert_type": "Phone Detected", "severity": "CRITICAL"})
            return JsonResponse({
                "phone_detected": True, 
                "confidence": round(confidence, 2), 
                "trigger": "BUZZER_ACTIVATE"
            })
            
        return JsonResponse({"phone_detected": False, "confidence": round(confidence, 2)})


def safety_logs(request, user_id):
    user = _auth_user(request)
    if not user or str(user.id) != str(user_id):
        return JsonResponse({"error": "Authentication required"}, status=401)
    logs = list(safety_logs_collection.find({"user_id": str(user_id)}, {'_id': 0}).sort('timestamp', -1).limit(50))
    return JsonResponse(logs, safe=False)


def get_all_safety_logs(request):
    _, error = _require_admin(request)
    if error:
        return error
    logs = list(safety_logs_collection.find({}, {'_id': 0}).sort('timestamp', -1).limit(100))
    return JsonResponse(logs, safe=False)
