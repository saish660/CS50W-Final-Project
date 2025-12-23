import {csrftoken} from "./main.js";

const results_div = document.querySelector("#search-results-div");
const search_btn = document.querySelector("#go-btn");
const search_bar = document.querySelector("#search-bar");

search_btn.addEventListener('click', getSearchResults);
search_bar.addEventListener('keydown', (event) => {
    if (event.key === "Enter") {
        search_btn.click();
    }
})

function getSearchResults() {
    const query = search_bar.value;

    results_div.innerHTML = "";
    let response_data = [];

    fetch('/search/', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
            'Accept': 'application/json',
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRFToken': csrftoken,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            'query': query
        })
    })
        .then(response => response.json())
        .then(data => {
            let results = data.query_results;
            let indices = [
                "NMS", "NYQ"
            ]

            for (let i in results) {
                if (indices.includes(results[i].exchange)) {
                    response_data.push(results[i]);
                }
            }

            if (response_data.length === 0) {
                results_div.innerHTML = "Try searching for company name";
                return;
            }

            response_data.forEach(quote => {
                const card_html = `
                <a class="search-result-card" href="/quote/${quote.symbol}">
                   ${quote.exchange}
                    <span class="quote-exchange">${quote.exchDisp}</span>
                    <div>
                        <span class="quote-symbol investment-symbol">${quote.symbol}</span>
                        <span class="quote-name">${quote.longname ? `${quote.longname}` : `${quote.shortname ? `${quote.shortname}` : `---`}`}</span>
                    </div>
                    <div>
                        ${quote.industryDisp ? `<span class="quote-industry">${quote.industryDisp}</span>` : ''}
                        ${quote.sectorDisp ? `<span class="quote-sector">${quote.sectorDisp}</span>` : ''}
                    </div>
                </a>
            `;
                results_div.innerHTML += card_html;
            });
        })
}
