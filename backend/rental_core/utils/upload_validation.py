"""Validate supported image data URLs before contacting storage."""
import base64
import binascii
import io
import warnings
from PIL import Image

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 20_000_000
ALLOWED_TYPES = {'image/jpeg': 'JPEG', 'image/png': 'PNG'}

class UploadValidationError(ValueError):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def validate_image_data_url(value):
    if not isinstance(value, str) or ',' not in value:
        raise UploadValidationError('Provide a JPEG or PNG image as a base64 data URL.')
    header, encoded = value.split(',', 1)
    mime = header.removeprefix('data:').removesuffix(';base64')
    if header != f'data:{mime};base64' or mime not in ALLOWED_TYPES:
        raise UploadValidationError('Only JPEG and PNG images are accepted.', 415)
    if len(encoded) > ((MAX_IMAGE_BYTES + 2) // 3) * 4:
        raise UploadValidationError('Image must be 5 MiB or smaller.', 413)
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (ValueError, binascii.Error):
        raise UploadValidationError('Image contains invalid base64 data.') from None
    if not raw or len(raw) > MAX_IMAGE_BYTES:
        raise UploadValidationError('Image must contain data and be 5 MiB or smaller.', 413)
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw)) as image:
                if image.format != ALLOWED_TYPES[mime]:
                    raise UploadValidationError('Image contents do not match its declared type.', 415)
                if image.width * image.height > MAX_PIXELS:
                    raise UploadValidationError('Image dimensions exceed the 20 megapixel limit.', 413)
                image.verify()
    except UploadValidationError:
        raise
    except Exception:
        raise UploadValidationError('Image is corrupted or cannot be decoded.') from None
    return mime
