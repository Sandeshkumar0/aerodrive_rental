"""Isolated UI contract checks; production backend behavior is unchanged."""
import datetime
from unittest.mock import patch
from django.utils import timezone
from .tests import ReservationLifecycleTests
from .document_store import Collection


class VerificationContractTests(ReservationLifecycleTests):
    def create_booking(self):
        token=self.signup()
        Collection('cars').insert_one({'id':1,'make':'Sample','model':'Car','image_url':'https://example.invalid/car.jpg','price_per_day':100,'availability':True})
        with patch('rental_core.views.otp_service.generate_otp',return_value='123456'),patch('rental_core.views.otp_service.send_mock_sms'):
            response=self.post('/api/book-car/',{'car_id':1,'start_date':'2030-01-01','end_date':'2030-01-03','distance':20},token)
        self.assertEqual(response.status_code,200)
        return token,response.json()['booking_id']

    def test_expired_otp_returns_error_and_preserves_existing_cancel_behavior(self):
        token,booking_id=self.create_booking()
        Collection('bookings').update_one({'id':booking_id},{'$set':{'booking_otp_expires_at':(timezone.now()-datetime.timedelta(seconds=1)).isoformat()}})
        response=self.post('/api/verify-otp/',{'booking_id':booking_id,'otp':'123456'},token)
        self.assertEqual(response.status_code,400)
        self.assertEqual(response.json()['error'],'OTP expired')
        self.assertEqual(Collection('bookings').find_one({'id':booking_id})['status'],'canceled')
        self.assertTrue(Collection('cars').find_one({'id':1})['availability'])

    def test_identity_failure_does_not_activate_then_success_is_server_authoritative(self):
        token,booking_id=self.create_booking()
        self.assertEqual(self.post('/api/verify-otp/',{'booking_id':booking_id,'otp':'123456'},token).status_code,200)
        payload={'booking_id':booking_id,'otp':'123456','license_url':'https://example.invalid/synthetic-license.png','selfie_url':'https://example.invalid/synthetic-selfie.png'}
        with patch('rental_core.views.cnn_verify.siamese_cosine_match',return_value=0.2):
            failed=self.post('/api/verify-documents/',payload,token)
        self.assertFalse(failed.json()['verified'])
        self.assertEqual(Collection('bookings').find_one({'id':booking_id})['status'],'pending')
        with patch('rental_core.views.cnn_verify.siamese_cosine_match',return_value=0.95):
            success=self.post('/api/verify-documents/',payload,token)
        self.assertTrue(success.json()['access_granted'])
        record=self.client.get(f'/api/booking/{booking_id}/',HTTP_AUTHORIZATION=f'Bearer {token}').json()
        self.assertEqual(record['status'],'active')
        self.assertTrue(record['identity_verified'])
