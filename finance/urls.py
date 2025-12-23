from django.urls import path
from . import views                 

urlpatterns = [
    path("", views.index, name="index"),
    path("quote/<str:symbol>", views.quote, name="quote"),
    path("get_quote/", views.get_quote, name="get_quote"),
    path("portfolio/", views.portfolio, name="portfolio"),
    path("accounts/", views.accounts, name="accounts"),
    path("login/", views.login_user, name="login"),
    path("signup/", views.signup, name="signup"),
    path("logout/", views.logout_user, name="logout"),
    path("watchlist/", views.watchlist, name="watchlist"),
    path("search/", views.search, name="search"),
    path("get_portfolio_graph/", views.get_portfolio_graph, name="get_portfolio_graph"),
    path("record_sale/", views.record_sale, name="record_sale"),
    path("leaderboard/", views.leaderboard, name="leaderboard"),
    path("leaderboard/<int:mode>/", views.leaderboard, name="realised_gain_leaderboard")
]