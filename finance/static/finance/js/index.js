import {csrftoken} from "./main.js";

get_portfolio_graph()


function get_portfolio_graph() {
    fetch('/get_portfolio_graph/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': csrftoken,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
    })
        .then(response => {
            return response.json()
        })
        .then(data => {
            drawChart(data)

        })

}


function drawChart(jsonData) {
    const chart_element = document.getElementById('myChart');
    Chart.defaults.font.family = "'Outfit', 'Helvetica', 'Arial', sans-serif";
    new Chart(chart_element, {
        type: 'line',
        data: {
            labels: generateTimeIntervals('09:30', '16:00', 1)
            ,
            datasets: [{
                label: '',
                data: jsonData,
                fill: false,
                tension: 0.4,
                borderWidth: 2,
                borderColor: 'grey',
                pointStyle: 'circle',
                pointRadius: (ctx) => ctx.dataIndex === ctx.dataset.data.length - 1 ? 4 : 0,
                pointBackgroundColor: 'grey'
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
                        maxTicksLimit: 5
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

function generateTimeIntervals(startTime, endTime, intervalMinutes) {
    let timeIntervals = [];

    let start = new Date(`1970-01-01T${startTime}`);
    let end = new Date(`1970-01-01T${endTime}`);

    while (start <= end) {
        timeIntervals.push(start.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}));
        start.setMinutes(start.getMinutes() + intervalMinutes);
    }
    return timeIntervals;
}
