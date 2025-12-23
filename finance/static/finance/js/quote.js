import {csrftoken, show_snackbar} from "./main.js";


let jsonData;
let price_graph = null
let period = '1d'
let interval
let symbol;
let line_color;
let stock_data;

const period_options_list = document.querySelectorAll(".graph-period")
period_options_list.forEach((button) => {
    button.addEventListener('click', () => {
        period = button.getAttribute("data-period")
        switch (period) {
            case "1d":
                interval = "1m"
                break
            case "5d":
                interval = "15m"
                break
            case "1m":
                interval = "1d"
                break
            case "3m":
                interval = "1d"
                break
            case "6m":
                interval = "1d"
                break
            case "1y":
                interval = "1d"
                break
            case "5y":
                interval = "1d"
                break
        }
        get_data(true)
    })
})


switch (period) {
    case "1d":
        interval = "1m"
        break
    case "5d":
        interval = "15m"
        break
    case "1m":
        interval = "1d"
        break
    case "3m":
        interval = "1d"
        break
    case "6m":
        interval = "1d"
        break
    case "1y":
        interval = "1d"
        break
    case "5y":
        interval = "1d"
        break
}


let symbolTag = document.querySelector(".quote_symbol")
symbol = symbolTag.innerText


function get_data() {
    fetch('/get_quote/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': csrftoken,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            'symbol': symbol,
            'period': period,
            'interval': interval
        })
    })
        .then(response => {
            return response.json()
        })
        .then(data => {
            let jsonData = data
            stock_data = jsonData.stock_data

            let today = new Date()

            let start_date = new Date()
            start_date.setHours(9);
            start_date.setMinutes(30);
            start_date.setSeconds(0);
            start_date.setMilliseconds(0);

            switch (period) {
                case "1d":
                    today.setHours(16);
                    today.setMinutes(0);
                    today.setSeconds(0);
                    break;

                case "5d":
                    start_date.setDate(today.getDate() - 5);
                    break;

                case "1m":
                    start_date.setMonth(start_date.getMonth() - 1);
                    break;

                case "3m":
                    start_date.setMonth(start_date.getMonth() - 3);
                    break;

                case "6m":
                    start_date.setMonth(start_date.getMonth() - 6);
                    break;

                case "1y":
                    start_date.setMonth(start_date.getMonth() - 12);
                    break;

                case "5y":
                    start_date.setMonth(start_date.getMonth() - 60);
                    break;
            }


            switch (period) {
                case "1d":
                    interval = 1
                    break

                case "5d":
                    interval = 15
                    break

                case "1m":
                    interval = 1440
                    break

                case "3m":
                    interval = 1440
                    break

                case "6m":
                    interval = 1440
                    break

                case "1y":
                    interval = 1440
                    break

                case "5y":
                    interval = 1440
                    break
            }

            drawChart(jsonData.opening_values, [start_date, today, interval], period, period)

        })

}

get_data()

function drawChart(jsonData, timings, graph_period, period) {
    const chart_element = document.getElementById('myChart');

    if (price_graph !== null) {
        price_graph.destroy();
    }

    if (period === "1d") {
        let priceTag = document.querySelector(".quote_change_value")
        let priceChange = parseFloat(priceTag.getAttribute("data-price-change"))

        if (priceChange < 0) {
            line_color = "#ea4051"
        } else if (priceChange > 0) {
            line_color = "#2ec44a"
        } else {
            line_color = "grey"
        }
    } else {
        let startingPrice = jsonData[0]
        let endPrice = jsonData[jsonData.length - 1]

        if (startingPrice === endPrice) {
            line_color = "grey";
        } else if (startingPrice > endPrice) {
            line_color = "#ea4051"
        } else {
            line_color = "#2ec44a"
        }


    }


    Chart.defaults.font.family = "'Outfit', 'Helvetica', 'Arial', sans-serif";
    price_graph = new Chart(chart_element, {
        type: 'line',
        data: {
            labels: generateTimeIntervals(timings[0], timings[1], timings[2], graph_period)
            ,
            datasets: [{
                label: '',
                data: jsonData,
                fill: false,
                tension: 0.1,
                borderWidth: 2,
                borderColor: line_color,
                pointStyle: 'circle',
                pointRadius: (ctx) => ctx.dataIndex === ctx.dataset.data.length - 1 ? 4 : 0,
                pointBackgroundColor: line_color
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                x: {
                    ticks: {
                        autoSkip: true,
                        maxTicksLimit: 5,
                    },
                    grid: {display: false},
                    border: {
                        color: 'rgba(200, 200, 200, 0.2)'
                    }
                },
                y: {
                    ticks: {
                        stepSize: 1
                    },
                    suggestedMin: Math.min(...jsonData) * 0.98,
                    suggestedMax: Math.max(...jsonData) * 1.02,
                    grid: {color: "rgba(200, 200, 200, 0.2)"},
                    border: {
                        color: 'rgba(200, 200, 200, 0.2)'
                    }
                }
            }
        }
    });
}


function generateTimeIntervals(startDateTime, endDateTime, intervalMinutes, graph_period) {
    let timeIntervals = [];

    let start = new Date(startDateTime);
    let end = new Date(endDateTime);

    const marketOpenTime = 9.5; // 9:30 AM as decimal (9.5)
    const marketCloseTime = 16;

    while (start <= end) {
        if (graph_period !== "1d") {
            let dayOfWeek = start.getDay();
            if (dayOfWeek === 0 || dayOfWeek === 6) {
                start.setMinutes(start.getMinutes() + intervalMinutes);
                continue;
            }
        }

        let currentTime = start.getHours() + start.getMinutes() / 60;
        if (currentTime < marketOpenTime || currentTime > marketCloseTime) {
            start.setMinutes(start.getMinutes() + intervalMinutes);
            continue;
        }

        let formatted
        if (graph_period === "1d") {
            formatted = start.toLocaleString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            }).replace(',', '');
        } else if (["5d", "1m", "3m", "6m", "1y"].includes(graph_period)) {
            formatted = start.toLocaleString('en-GB', {
                month: 'short',
                day: '2-digit'
            }).replace(',', '');
        } else if (graph_period === "5y") {
            formatted = start.toLocaleString('en-GB', {
                year: 'numeric',
                month: 'short',
                day: '2-digit'
            }).replace(',', '');
        }

        timeIntervals.push(formatted.trim());

        start.setMinutes(start.getMinutes() + intervalMinutes);
    }
    console.log(timeIntervals)
    return timeIntervals;
}


const addToWatchlistBtn = document.querySelector("#add_to_watchlist_btn")

if (addToWatchlistBtn) {

    addToWatchlistBtn.addEventListener('click', () => {
        fetch('/watchlist/', {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRFToken': csrftoken,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                'symbol': symbol.toUpperCase()
            })
        })
            .then(response => {
                return response.json()
            })
            .then(response => {
                if (response === -1) {
                    show_snackbar("Removed from watchlist")
                } else if (response === 1) {
                    show_snackbar("Added to watchlist")
                }
            })
    })


}
