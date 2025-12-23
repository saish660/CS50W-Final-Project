from django import template
from datetime import datetime

register = template.Library()


@register.filter(name="format_iso_date")
def format_iso_date(value):
    dt = datetime.fromisoformat(value)
    return dt.strftime("%d %b %Y %I:%M %p")
