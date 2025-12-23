from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    portfolio = models.JSONField(null=True, default=dict, blank=True)
    watchlist = models.JSONField(null=True, default=list, blank=True)
    portfolio_details = models.JSONField(null=True, default=dict, blank=True)
