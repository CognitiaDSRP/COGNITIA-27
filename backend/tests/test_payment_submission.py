"""Payment proof validation: 12-digit UPI UTR and a Google Drive screenshot link."""
import os
import unittest

os.environ.setdefault("DATABASE_URL", "sqlite:///unused-payment-test.db")

from pydantic import ValidationError

from app.models.transaction import Transaction
from app.schemas.transaction import PaymentSubmission

BASE = {"order_id": "CAT-1234567890", "amount": "200.00"}
DRIVE = "https://drive.google.com/file/d/1AbC/view?usp=sharing"


class PaymentSubmissionTests(unittest.TestCase):
    def test_valid_submission(self):
        p = PaymentSubmission(**BASE, utr="4123 4567 8901", payment_image_url=DRIVE)
        self.assertEqual(p.utr, "412345678901")

    def test_utr_must_be_12_digits(self):
        for bad in ("8585858585", "1234567890123", "41234567890A"):
            with self.assertRaises(ValidationError) as ctx:
                PaymentSubmission(**BASE, utr=bad, payment_image_url=DRIVE)
            self.assertIn("12 digits", str(ctx.exception))

    def test_link_must_be_google_drive(self):
        for bad in ("https://gdhghgfhjc", "http://drive.google.com/file/d/1", "https://example.com/x.png"):
            with self.assertRaises(ValidationError) as ctx:
                PaymentSubmission(**BASE, utr="412345678901", payment_image_url=bad)
            self.assertIn("Google Drive", str(ctx.exception))
        PaymentSubmission(**BASE, utr="412345678901", payment_image_url="https://docs.google.com/document/d/1/edit")

    def test_timestamp_is_set_by_the_app(self):
        # the hosted database has no default on transaction_logs.timestamp
        self.assertIsNotNone(Transaction.__table__.c.timestamp.default)


if __name__ == "__main__":
    unittest.main()
