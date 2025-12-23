const mainMenuIcon = document.querySelector(".main-menu-icon")
const mainMenuDiv = document.querySelector(".main-menu")
const screenCover = document.querySelector(".screen-cover")


function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            // Does this cookie string begin with the name we want?
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}


mainMenuIcon.addEventListener('click', toggleMenuVisibility)

function toggleMenuVisibility() {
    if (mainMenuDiv.classList.contains("visible-menu"))
        hideMenu()
    else
        showMenu()
}

function hideMenu() {
    mainMenuDiv.classList.remove("visible-menu")
    screenCover.classList.remove("visible-screen-cover")
}

function showMenu() {
    mainMenuDiv.classList.add("visible-menu")
    screenCover.classList.add("visible-screen-cover")
}

screenCover.addEventListener('click', () => {
    hideMenu();
})


export function show_snackbar(message, duration = 5000) {
    const snackbar = document.querySelector('.snackbar');
    const progressbar = document.querySelector('.snackbar div');
    const messageElement = document.querySelector('.snackbar p');
    let timeoutId;

    clearTimeout(timeoutId);

    messageElement.textContent = message;
    snackbar.style.left = "0";

    progressbar.style.width = "100%";
    progressbar.style.transition = "width 0s";

    setTimeout(() => {
        progressbar.style.transition = `width ${duration / 1000}s linear`;
        progressbar.style.width = "0%";
    }, 100);

    timeoutId = setTimeout(() => {
        snackbar.style.left = "-100%";
    }, duration + 100);
}


export const csrftoken = getCookie('csrftoken');



