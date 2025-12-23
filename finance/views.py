import uuid
from django.shortcuts import render, reverse
from django.http import HttpResponse, JsonResponse, HttpResponseRedirect
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_POST
from django.contrib.auth.decorators import login_required
from django.contrib.auth import authenticate, login, logout
from .models import User
from datetime import datetime, timedelta
import pytz
import yfinance as yf
import json
from currency_symbols import CurrencySymbols

exchange_timings = {
    'NMS': ('09:30', '16:00'),
    'NYQ': ('09:30', '16:00'),
    'BSE': ('09:15', '15:30'),
    'NSI': ('09:15', '15:30'),
}


def get_index_data(symbol):
    index_value = yf.Ticker("^" + symbol).fast_info['lastPrice']
    previous_close = yf.Ticker("^" + symbol).info['previousClose']
    change = index_value - previous_close
    change_percentage = (change / previous_close) * 100

    return {
        "index_value": f"{round(index_value, 2):,}",
        "previous_close": round(previous_close, 2),
        "change": round(change, 2),
        "change_percentage": round(change_percentage, 2)
    }


def get_stock_data(symbol):
    stock = yf.Ticker(symbol)
    price = stock.info['regularMarketPrice']
    previous_close = stock.info['previousClose']
    change = price - previous_close
    change_percentage = (change / previous_close) * 100

    try:
        name = stock.info['longName']
    except KeyError:
        name = stock.info['shortName']

    return {
        "price": price,
        "previous_close": previous_close,
        "change": change,
        "change_percentage": change_percentage,
        "name": name,
        "symbol": symbol.upper(),
        "currency": CurrencySymbols.get_symbol(stock.info['currency'])
    }


@login_required(login_url='login')
def index(request):
    indices = {"IXIC", "GSPC", "DJI", "RUT", "VIX"}
    user = request.user
    stocks = user.watchlist
    return render(request, "finance/index.html", {
        **{symbol: get_index_data(symbol) for symbol in indices},
        "portfolio_details": get_portfolio_details(request.user.portfolio),
        "watchlist": {symbol: get_stock_data(symbol) for symbol in stocks}
    })


# This view just gets the stocks basic info
@ensure_csrf_cookie
def quote(request, symbol):
    return render(request, "finance/quote.html", {
        **get_stock_data(symbol)
    })


@require_POST
def get_quote(request):
    data = json.loads(request.body)
    symbol = data.get('symbol')
    period = data.get('period')
    interval = data.get('interval')
    frequency = interval

    if interval.endswith("m"):
        frequency = interval.replace("m", "min")
    elif interval.endswith("h"):
        frequency = interval.replace("h", "H")
    elif interval.endswith("d"):
        frequency = interval.replace("d", "D")
    elif interval.endswith("wk"):
        frequency = interval.replace("wk", "W")
    elif interval.endswith("mo"):
        frequency = interval.replace("mo", "M")

    if period.endswith("m"):
        period = period.replace("m", "mo")

    stock = yf.Ticker(symbol)
    stock_data = get_stock_data(symbol)
    price_dataframe = stock.history(period=period, interval=interval)
    price_dataframe = price_dataframe.resample(frequency).ffill()
    price_dataframe = price_dataframe[price_dataframe.index.weekday < 5]

    if period[1] == 'd':
        price_dataframe = price_dataframe.between_time('09:30', '16:00')

    opening_values = []
    timings = exchange_timings[stock.info['exchange']]

    for series in price_dataframe.iterrows():
        open_value = series[1]['Open']
        opening_values.append(round(float(open_value), 2))

    context = {
        'opening_values': opening_values,
        'stock_data': stock_data,
        'timings': timings
    }

    return JsonResponse(context, safe=False)


def get_portfolio_details(user_portfolio):
    if not user_portfolio:
        return {
            "value": 0,
        }

    portfolio_invested_value = 0
    current_portfolio_value = 0
    previous_day_portfolio_value = 0

    for investment in user_portfolio.values():
        stock = yf.Ticker(investment['symbol'])
        current_price = stock.info['regularMarketPrice']
        total_quantity = investment['total_quantity']
        previous_price = stock.info['previousClose']
        portfolio_invested_value += investment['total_invested']
        current_portfolio_value += current_price * total_quantity

        for purchase in investment['purchases']:
            purchase_date = datetime.fromisoformat(purchase['date'])
            if purchase_date.date() == (
                    datetime.now(pytz.timezone("US/Eastern")) - timedelta(hours=9, minutes=30)).date():
                previous_day_portfolio_value += purchase['price'] * purchase['quantity']
            else:
                previous_day_portfolio_value += previous_price * total_quantity

    one_day_change = current_portfolio_value - previous_day_portfolio_value
    portfolio_change_value = current_portfolio_value - portfolio_invested_value

    return {
        "value": current_portfolio_value,
        "change_percent": (portfolio_change_value / portfolio_invested_value) * 100,
        "change_value": portfolio_change_value,
        "oneday_change_value": one_day_change,
        "oneday_change_percent": (one_day_change / current_portfolio_value) * 100
    }


@login_required(login_url='accounts')
def portfolio(request):
    if request.method == "GET":
        user_portfolio = request.user.portfolio

        return render(request, "finance/portfolio.html", {
            "portfolio_details": get_portfolio_details(user_portfolio),
            "portfolio": {
                symbol.upper(): {
                    "data": get_stock_data(symbol),
                    "purchases": user_portfolio[symbol]['purchases'],
                    "total_invested": user_portfolio[symbol]['total_invested'],
                    "total_quantity": user_portfolio[symbol]['total_quantity'],
                    "current_price": (get_stock_data(symbol)['price'] * user_portfolio[symbol]['total_quantity']),
                    "price_change": (get_stock_data(symbol)['price'] * user_portfolio[symbol]['total_quantity']) -
                                    user_portfolio[symbol]['total_invested'],
                } for symbol in user_portfolio.keys()
            }
        })
    elif request.method == "POST":
        data = json.loads(request.body).get('data')
        symbol = data['symbol'].lower()
        quantity = float(data['quantity'].replace(",", ""))
        purchase_price = yf.Ticker(symbol).info['regularMarketPrice']
        date = datetime.now(pytz.timezone('US/Eastern')).isoformat()
        user = request.user

        if yf.Ticker(symbol).info['exchange'] not in ['NMS', 'NYQ']:
            return HttpResponse(-1, status=400)

        if symbol in user.portfolio.keys():
            user.portfolio[symbol]['purchases'].append({
                "quantity": quantity,
                "price": purchase_price,
                "date": date,
                "uuid": str(uuid.uuid4())
            })
            user.portfolio[symbol]['total_invested'] += quantity * purchase_price
            user.portfolio[symbol]['total_quantity'] += quantity
        else:
            user.portfolio[symbol] = {
                "symbol": symbol,
                "currency": yf.Ticker(symbol).info['currency'],
                "total_quantity": quantity,
                "total_invested": quantity * purchase_price,
                "purchases": [{
                    "quantity": quantity,
                    "price": purchase_price,
                    "date": date,
                    "uuid": str(uuid.uuid4())
                }]
            }

        user.save()

        return HttpResponse(1, status=200)


def signup(request):
    if request.method == "POST":
        first_name = request.POST.get("fname")
        last_name = request.POST.get("lname")
        username = request.POST.get("signup_username").lower()
        email = request.POST.get("email")
        password = request.POST.get("signup_password")

        if User.objects.filter(username=username).exists():
            return HttpResponse("username already taken")

        new_user = User.objects.create_user(username=username, first_name=first_name, last_name=last_name, email=email,
                                            password=password)
        new_user.date_joined += timedelta(hours=5, minutes=30)
        new_user.portfolio_details['gain_loss'] = 0
        new_user.save()
        login(request, new_user)
        return HttpResponseRedirect(reverse("index"))

    return render(request, "finance/accounts.html")


def login_user(request):
    if request.method == "POST":
        username = request.POST.get("login_username").lower()
        password = request.POST.get("login_password")
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            return HttpResponseRedirect(reverse("index"))
        else:
            return HttpResponse("Invalid username or password")

    return render(request, "finance/accounts.html")


@login_required(login_url='accounts')
def logout_user(request):
    logout(request)
    return HttpResponseRedirect(reverse("signup"))


def accounts(request):
    return render(request, "finance/accounts.html")


@login_required(login_url='accounts')
def watchlist(request):
    if request.method == "GET":
        stocks = request.user.watchlist

        return render(request, "finance/watchlist.html", {
            "stocks": {symbol: get_stock_data(symbol) for symbol in stocks}
        })
    elif request.method == "POST":
        data = json.loads(request.body)
        symbol = data.get("symbol")
        user = request.user
        if symbol in user.watchlist:
            user.watchlist.remove(symbol)
            action = -1
        else:
            user.watchlist.append(symbol)
            action = 1
        user.save()
        return HttpResponse(action, content_type="application/json")


@ensure_csrf_cookie
def search(request):
    if request.method == "GET":
        return render(request, "finance/search.html")

    data = json.loads(request.body)
    query = data.get("query")
    result = yf.Search(query, max_results=50, news_count=0, include_cb=False, enable_fuzzy_query=True,
                       recommended=50).quotes

    return JsonResponse({"query_results": result})


@login_required(login_url='accounts')
def get_portfolio_graph(request):
    if request.method != "POST":
        return HttpResponseRedirect(reverse("index"))

    points = []

    user_portfolio = request.user.portfolio
    for investment in list(user_portfolio.values()):
        for purchase in investment['purchases']:
            stock = yf.Ticker(investment['symbol'])
            price_dataframe = stock.history(period='1d', interval='1m')
            price_dataframe = price_dataframe.resample('1min').ffill()
            opening_values = []
            purchase_date = datetime.fromisoformat(purchase['date']).strftime("%Y-%m-%dT%H:%M:%S%z")

            for series in price_dataframe.iterrows():
                date = series[0].to_pydatetime().strftime("%Y-%m-%dT%H:%M:%S%z")
                if datetime.fromisoformat(date) >= datetime.fromisoformat(purchase_date):
                    opening_values.append(float(series[1]['Open']) * purchase['quantity'])
                else:
                    opening_values.append(0)

            points.append(opening_values)

    graph_points = [round(sum(x), 2) for x in zip(*points)]

    return JsonResponse(graph_points, safe=False)


@login_required(login_url='accounts')
def record_sale(request):
    if request.method != "POST":
        return HttpResponseRedirect(reverse('index'))

    data = json.loads(request.body)
    symbol = data.get("symbol").lower()
    uuid = data.get("uuid")
    quantity = int(data.get("quantity"))
    portfolio = request.user.portfolio

    if symbol not in portfolio.keys():
        return JsonResponse(-1, safe=False)

    purchase_index = next((i for i, item in enumerate(portfolio[symbol]['purchases']) if item["uuid"] == uuid), None)
    price = portfolio[symbol]['purchases'][purchase_index]['price']

    if quantity == portfolio[symbol]['total_quantity']:
        portfolio.pop(symbol)
    elif 0 < quantity < portfolio[symbol]['total_quantity']:
        portfolio[symbol]['purchases'][purchase_index]['quantity'] -= quantity

        portfolio[symbol]['purchases'] = [
            purchase for purchase in portfolio[symbol]['purchases'] if purchase['quantity']
        ]

        if not portfolio[symbol]['purchases']:
            portfolio.pop(symbol)

        portfolio[symbol]['total_quantity'] -= quantity
        portfolio[symbol]['total_invested'] -= price * quantity
    request.user.portfolio_details['gain_loss'] += (yf.Ticker(symbol).info["regularMarketPrice"] - price) * quantity
    request.user.save()

    return JsonResponse(1, safe=False)


@login_required(login_url="accounts")
def leaderboard(request, mode=None):
    users = User.objects.all()
    portfolios = {}

    for user in users:
        if user.portfolio:
            portfolios[user.username] = get_portfolio_details(user.portfolio)

    if mode is not None:
        for user in users:
            portfolios[user.username] = get_portfolio_details(user.portfolio)
            portfolios[user.username]['gain_loss'] = user.portfolio_details['gain_loss']
        portfolios = sorted(portfolios.items(), key=lambda item: item[1]['gain_loss'], reverse=True)
    else:
        portfolios = sorted(portfolios.items(), key=lambda item: item[1]['change_value'], reverse=True)

    return render(request, 'finance/leaderboard.html', {
        "portfolios": portfolios,
        "mode": mode
    })
