from django import template

register = template.Library()


@register.filter(name="subtract")
def subtract(value, arg):
    value = float(value)
    arg = float(arg)
    return round(value - arg, 2)
