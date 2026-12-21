from django.test import TestCase
from .document_store import Collection


class DocumentStoreTests(TestCase):
    def test_updates_only_matching_available_car(self):
        cars = Collection('cars')
        cars.insert_one({'id': 1, 'availability': True})
        query = {'id': 1, 'availability': True}
        self.assertFalse(cars.find_one_and_update(query, {'$set': {'availability': False}})['availability'])
        self.assertIsNone(cars.find_one_and_update(query, {'$set': {'availability': False}}))

    def test_sorts_filters_and_unsets(self):
        bookings = Collection('bookings')
        bookings.insert_many([{'id': 'a', 'user_id': '1', 'secret': 'x'}, {'id': 'b', 'user_id': '1'}, {'id': 'c', 'user_id': '2'}])
        bookings.update_one({'id': 'a'}, {'$unset': {'secret': ''}})
        self.assertNotIn('secret', bookings.find_one({'id': 'a'}))
        self.assertEqual([b['id'] for b in bookings.find({'user_id': '1'}).sort('_id', -1).limit(2)], ['b', 'a'])

import base64
import io
from unittest.mock import patch
from django.test import override_settings
from PIL import Image


@override_settings(ALLOWED_HOSTS=['testserver'], EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class ReservationLifecycleTests(TestCase):
    def post(self, path, data, token=None):
        headers = {'HTTP_AUTHORIZATION': f'Bearer {token}'} if token else {}
        return self.client.post(path, data, content_type='application/json', **headers)

    def signup(self, email='renter@example.invalid'):
        response = self.post('/api/auth/register/', {'name':'Test renter','email':email,'phone':'0000000000','password':'test-password-strong'})
        self.assertEqual(response.status_code, 200)
        return response.json()['access']

    @patch('rental_core.views.otp_service.send_mock_sms')
    @patch('rental_core.views.otp_service.generate_otp', return_value='123456')
    def test_authenticated_booking_conflict_and_otp_confirmation(self, *_):
        token = self.signup()
        Collection('cars').insert_one({'id':1,'make':'Sample','model':'Car','image_url':'https://example.invalid/car.jpg','price_per_day':100,'availability':True})
        self.assertTrue(self.client.get('/api/cars/').json()[0]['availability'])
        payload = {'car_id':1,'start_date':'2030-01-01','end_date':'2030-01-03','distance':20}
        self.assertEqual(self.post('/api/book-car/', payload).status_code, 401)
        booked = self.post('/api/book-car/', payload, token)
        self.assertEqual(booked.status_code, 200)
        booking_id = booked.json()['booking_id']
        self.assertTrue(self.client.get('/api/cars/').json()[0]['availability'])
        self.assertEqual(self.post('/api/book-car/', payload, token).status_code, 409)
        other = self.signup('other@example.invalid')
        detail_url = f'/api/booking/{booking_id}/'
        detail = self.client.get(detail_url, HTTP_AUTHORIZATION=f'Bearer {token}')
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json()['id'], booking_id)
        self.assertEqual(self.client.get(detail_url, HTTP_AUTHORIZATION=f'Bearer {other}').status_code, 404)
        self.assertEqual(self.post('/api/verify-otp/', {'booking_id':booking_id,'otp':'123456'}, other).status_code, 404)
        self.assertEqual(self.post('/api/verify-otp/', {'booking_id':booking_id,'otp':'999999'}, token).status_code, 400)
        confirmed = self.post('/api/verify-otp/', {'booking_id':booking_id,'otp':'123456'}, token)
        self.assertEqual(confirmed.status_code, 200)
        self.assertTrue(Collection('bookings').find_one({'id':booking_id})['otp_verified'])
        self.assertEqual(len(__import__('django.core.mail', fromlist=['outbox']).outbox), 1)

        touching_dates = {**payload, 'start_date': '2030-01-03', 'end_date': '2030-01-05'}
        later_dates = {**payload, 'start_date': '2030-01-04', 'end_date': '2030-01-05'}
        self.assertEqual(self.post('/api/book-car/', touching_dates, other).status_code, 409)
        self.assertEqual(self.post('/api/book-car/', later_dates, other).status_code, 200)
        cancel_url = f'/api/booking/{booking_id}/cancel/'
        self.assertEqual(self.post(cancel_url, {}, other).status_code, 404)
        self.assertEqual(self.post(cancel_url, {}, token).status_code, 200)
        self.assertEqual(self.post(cancel_url, {}, token).status_code, 409)
        self.assertEqual(self.post('/api/verify-documents/', {'booking_id': booking_id}, token).status_code, 409)
        self.assertEqual(self.post('/api/book-car/', payload, other).status_code, 200)
        self.assertEqual(self.post('/api/book-car/', later_dates, token).status_code, 409)


    @patch('rental_core.views.otp_service.send_mock_sms')
    @patch('rental_core.views.otp_service.generate_otp', side_effect=['111111', '222222'])
    def test_expired_pickup_code_can_be_replaced_without_losing_reservation(self, *_):
        token = self.signup()
        cars = Collection('cars')
        bookings = Collection('bookings')
        cars.insert_one({
            'id': 1, 'make': 'Sample', 'model': 'Car', 'image_url': 'https://example.invalid/car.jpg',
            'price_per_day': 100, 'availability': True,
        })
        dates = {'car_id': 1, 'start_date': '2030-01-02', 'end_date': '2030-01-02'}
        for fields in ({'distance': -1}, {'end_date': '2030-01-01'}, {'start_date': 'invalid'}, {'start_date': '2000-01-01'}):
            self.assertEqual(self.post('/api/book-car/', {**dates, **fields}, token).status_code, 400)
        self.assertTrue(cars.find_one({'id': 1})['availability'])

        booked = self.post('/api/book-car/', {**dates, 'distance': 0}, token)
        self.assertEqual(booked.status_code, 200)
        self.assertEqual(booked.json()['total_cost'], 100)
        booking_id = booked.json()['booking_id']
        resend_url = f'/api/booking/{booking_id}/pickup-code/'
        self.assertEqual(self.post(resend_url, {}, token).status_code, 429)
        bookings.update_one({'id': booking_id}, {'$set': {'booking_otp_expires_at': '2000-01-01T00:00:00+00:00'}})
        code = {'booking_id': booking_id, 'otp': '111111'}
        self.assertEqual(self.post('/api/verify-otp/', code, token).status_code, 400)
        self.assertEqual(bookings.find_one({'id': booking_id})['status'], 'pending')
        self.assertTrue(cars.find_one({'id': 1})['availability'])

        other = self.signup('other@example.invalid')
        self.assertEqual(self.post(resend_url, {}, other).status_code, 404)
        self.assertEqual(self.post(resend_url, {}, token).status_code, 200)
        self.assertEqual(self.post('/api/verify-otp/', code, token).status_code, 400)
        self.assertEqual(self.post('/api/verify-otp/', {**code, 'otp': '222222'}, token).status_code, 200)
        self.assertTrue(bookings.find_one({'id': booking_id})['otp_verified'])


@override_settings(ALLOWED_HOSTS=['testserver'], IMAGEKIT_PRIVATE_KEY='test-private-key')
class UploadTests(ReservationLifecycleTests):
    # Keep these independent of the lifecycle test inherited from the helper.
    def image(self, kind='PNG'):
        buffer=io.BytesIO(); Image.new('RGB',(2,2),'red').save(buffer,format=kind)
        mime='image/png' if kind=='PNG' else 'image/jpeg'
        return f'data:{mime};base64,'+base64.b64encode(buffer.getvalue()).decode()

    @patch('rental_core.utils.imagekit_service.get_imagekit_client')
    def test_valid_png_and_jpeg_reach_storage(self, client):
        client.return_value.files.upload.return_value.url='https://example.invalid/upload.png'
        token=self.signup()
        for kind in ['PNG','JPEG']:
            result=self.post('/api/imagekit/upload/', {'image_b64':self.image(kind)}, token)
            self.assertEqual(result.status_code,200)
        self.assertEqual(client.return_value.files.upload.call_count,2)

    @patch('rental_core.utils.imagekit_service.get_imagekit_client')
    def test_rejections_do_not_reach_storage(self, client):
        token=self.signup()
        for value, expected in [('data:text/html;base64,PGgxPng8L2gxPg==',415),('data:image/png;base64,bm90IGFuIGltYWdl',400),('data:image/png;base64,@@@@',400),('data:image/png;base64,'+'A'*(7*1024*1024),413)]:
            result=self.post('/api/imagekit/upload/', {'image_b64':value}, token)
            self.assertEqual(result.status_code,expected)
        client.assert_not_called()
