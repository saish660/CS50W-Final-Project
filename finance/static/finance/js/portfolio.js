import {csrftoken, show_snackbar} from "./main.js";

const addInvestmentBtn = document.querySelector("#addInvestmentBtn")
const closeDialogBtn = document.querySelector("#cancelBtn")
const confirmAddInvestmentBtn = document.getElementById("addInvestmentConfirmBtn")
const dialogBox = document.querySelector("#dialogBox")
const screenCover = document.querySelector(".screen-cover")

addInvestmentBtn.addEventListener('click', toggleDialogVisibility)

function toggleDialogVisibility() {
    if (dialogBox.classList.contains("visible-dialogBox"))
        hideDialogBox()
    else
        showDialogBox()
}

function showDialogBox() {
    dialogBox.classList.add("visible-dialogBox")
    screenCover.classList.add("visible-screen-cover")
}

function hideDialogBox() {
    dialogBox.classList.remove("visible-dialogBox")
    screenCover.classList.remove("visible-screen-cover")
}

screenCover.addEventListener('click', () => {
    hideDialogBox();
    hideRecordSaleDialog();
})

closeDialogBtn.addEventListener('click', () => {
    hideDialogBox()
})

const form = document.querySelector("#dialogBox")
confirmAddInvestmentBtn.addEventListener('click', () => {
    hideDialogBox()
    const dataObject = {}
    const formData = new FormData(form)

    formData.forEach((value, key) => {
        dataObject[key] = value;
    });

    fetch('/portfolio/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': csrftoken,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            'data': dataObject
        })
    })
        .then(response => {
            return response.json()
        })
        .then(response => {
            if (response === 1) {
                show_snackbar("Added to portfolio")
                location.href = location.href;
            } else {
                show_snackbar("An error occurred, Make sure symbol is correct")
            }
        })
})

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
                },
                title: {
                    display: true,
                    text: '1 Day price chart',
                    font: {
                        size: 16
                    }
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


const recordSaleBtnList = document.querySelectorAll(".record_sale")
const recordSaleDialogBox = document.querySelector(".record-sale-dialog-box")
const recordSaleDialogBoxQuantityInput = document.querySelector(".total-quantity-input")
const recordSaleDialogBoxSymbol = document.querySelector("#record-sale-symbol")
const recordSaleDialogBoxSubmitBtn = document.querySelector(".submit-record-sale-btn")

recordSaleBtnList.forEach((btn) => {
    btn.addEventListener('click', () => {
        let symbol = btn.getAttribute("data-symbol")
        let uuid = btn.getAttribute("data-uuid")

        recordSaleDialogBoxSymbol.innerText = symbol
        recordSaleDialogBoxQuantityInput.max = btn.getAttribute("data-total-quantity")
        recordSaleDialogBoxQuantityInput.value = ""

        if (recordSaleDialogBox.classList.contains("visible-dialogBox"))
            hideRecordSaleDialog()
        else
            showRecordSaleDialog()

        recordSaleDialogBoxSubmitBtn.addEventListener('click', () => {
            let quantity = document.querySelector(".total-quantity-input").value
            hideRecordSaleDialog()
            fetch('/record_sale/', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-CSRFToken': csrftoken,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    "symbol": symbol,
                    "quantity": quantity,
                    "uuid": uuid
                })
            })
                .then(response => {
                    return response.json()
                })
                .then(data => {
                    if (data === -1) {
                        show_snackbar("Something went wrong")
                    } else {
                        show_snackbar("Success")
                    }

                })
        })
    })


})

function showRecordSaleDialog() {
    recordSaleDialogBox.style.display = "block"
    screenCover.classList.add("visible-screen-cover")
}

function hideRecordSaleDialog() {
    recordSaleDialogBox.style.display = "none"
    screenCover.classList.remove("visible-screen-cover")
}
