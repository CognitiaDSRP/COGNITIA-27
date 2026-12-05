"""Payment submission: the transaction timestamp is set even where the database has no default."""
import os
import unittest

os.environ.setdefault("DATABASE_URL", "sqlite:///unused-payment-test.db")

from app.models.transaction import Transaction


class PaymentSubmissionTests(unittest.TestCase):
    def test_timestamp_is_set_by_the_app(self):
        # the hosted database has no default on transaction_logs.timestamp
        self.assertIsNotNone(Transaction.__table__.c.timestamp.default)


if __name__ == "__main__":
    unittest.main()
