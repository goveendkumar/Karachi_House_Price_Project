"""
Shared custom scikit-learn feature transformers for the Karachi Real Estate ML Pipeline.
Kept in an importable module so joblib serializes and deserializes pipelines cleanly
across train.py and app.py.
"""

from __future__ import annotations

import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin


class LocTypeFeatureAdder(BaseEstimator, TransformerMixin):
    """Add a combined `loc_type = location__property_type` interaction column."""

    def fit(self, X: pd.DataFrame, y=None):
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        df = X.copy()
        df["loc_type"] = (
            df["location"].astype(str) + "__" + df["property_type"].astype(str)
        )
        return df
