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
