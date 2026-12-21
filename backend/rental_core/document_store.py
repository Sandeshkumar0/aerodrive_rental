"""Small ORM-backed store for the prototype's existing document-shaped records."""
from django.db import transaction
from django.db.models import F
from .models import RentalDocument


class Cursor:
    def __init__(self, queryset):
        self.queryset = queryset

    def sort(self, key, direction):
        field = 'id' if key == '_id' else f'data__{key}'
        self.queryset = self.queryset.order_by(('-' if direction < 0 else '') + field)
        return self

    def limit(self, count):
        self.queryset = self.queryset[:count]
        return self

    def __iter__(self):
        return iter(self.queryset.values_list('data', flat=True))


class Collection:
    def __init__(self, name):
        self.name = name

    def _query(self, filters):
        return RentalDocument.objects.filter(collection=self.name, **{f'data__{key}': value for key, value in filters.items()})

    def find(self, filters, projection=None):
        return Cursor(self._query(filters))

    def find_one(self, filters):
        row = self._query(filters).first()
        return row.data if row else None

    def lock_one(self, filters):
        """Serialize changes to this document inside the caller's transaction."""
        rows = self._query(filters)
        # An UPDATE acquires a write lock on SQLite as well as PostgreSQL.
        rows.update(data=F('data'))
        row = rows.first()
        return row.data if row else None

    def exists(self, filters):
        return self._query(filters).exists()

    def insert_one(self, document):
        RentalDocument.objects.create(collection=self.name, data=document)

    def insert_many(self, documents):
        RentalDocument.objects.bulk_create([RentalDocument(collection=self.name, data=d) for d in documents])

    def delete_many(self, filters):
        self._query(filters).delete()

    def _update(self, filters, updates):
        with transaction.atomic():
            row = self._query(filters).select_for_update().first()
            if row is None:
                return None
            data = row.data.copy()
            data.update(updates.get('$set', {}))
            for key in updates.get('$unset', {}):
                data.pop(key, None)
            row.data = data
            row.save(update_fields=['data'])
            return data

    def update_one(self, filters, updates):
        self._update(filters, updates)

    def find_one_and_update(self, filters, updates, return_document=None):
        return self._update(filters, updates)
