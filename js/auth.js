/* Login finto per la demo: nessuna vera autenticazione, solo una password
   condivisa per simulare un accesso riservato. In un sito reale questa area
   sarebbe protetta da un vero sistema di login lato server. */
const STAFF_AUTH_KEY = "nuvolette_staff_auth";
const STAFF_PASSWORD = "tennis2026";

const loginScreen = document.getElementById("loginScreen");
const staffContent = document.getElementById("staffContent");
const loginPassword = document.getElementById("loginPassword");
const loginBtn = document.getElementById("loginBtn");
const loginError = document.getElementById("loginError");
const logoutLinkWrap = document.getElementById("logoutLinkWrap");
const logoutLink = document.getElementById("logoutLink");

function showStaffContent() {
  loginScreen.style.display = "none";
  staffContent.style.display = "block";
  logoutLinkWrap.style.display = "block";
}

function attemptLogin() {
  if (loginPassword.value === STAFF_PASSWORD) {
    sessionStorage.setItem(STAFF_AUTH_KEY, "1");
    showStaffContent();
  } else {
    loginError.style.display = "block";
    loginPassword.value = "";
    loginPassword.focus();
  }
}

if (sessionStorage.getItem(STAFF_AUTH_KEY) === "1") {
  showStaffContent();
} else {
  loginPassword.focus();
}

loginBtn.addEventListener("click", attemptLogin);
loginPassword.addEventListener("keydown", (e) => {
  if (e.key === "Enter") attemptLogin();
});

logoutLink.addEventListener("click", (e) => {
  e.preventDefault();
  sessionStorage.removeItem(STAFF_AUTH_KEY);
  location.reload();
});
