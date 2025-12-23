import {csrftoken, show_snackbar} from "./main.js";

let watchlist_btns = document.querySelectorAll(".add-investment-to-watchlist-btn")

watchlist_btns.forEach((button) => {
    let symbol = button.dataset.symbol

    button.addEventListener('click', () => {
        fetch('/watchlist/', {
            method: "POST",
            credentials: "same-origin",
            headers: {
                'Accept': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRFToken': csrftoken,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                'symbol': symbol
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
                location.href = location.href
            })
    })

})