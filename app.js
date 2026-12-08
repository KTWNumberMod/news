(() => {
  const ACCOUNTS_KEY = "ktwnumbermod-demo-accounts";
  const SESSION_KEY = "ktwnumbermod-demo-session";
  const encoder = new TextEncoder();

  function readAccounts() {
    try {
      const accounts = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "{}");
      return accounts && typeof accounts === "object" ? accounts : {};
    } catch {
      return {};
    }
  }

  async function passwordHash(password, salt) {
    const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: encoder.encode(salt), iterations: 120000, hash: "SHA-256" }, material, 256);
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, "0")).join("");
  }

  function setMessage(form, text) {
    form.querySelector(".form-message").textContent = text;
  }

  const signup = document.querySelector("#signup-form");
  if (signup) {
    signup.addEventListener("submit", async event => {
      event.preventDefault();
      const data = new FormData(signup);
      const name = String(data.get("name")).trim();
      const email = String(data.get("email")).trim().toLowerCase();
      const password = String(data.get("password"));
      const accounts = readAccounts();
      if (accounts[email]) return setMessage(signup, "An account with that email already exists in this browser.");
      try {
        const salt = crypto.randomUUID();
        accounts[email] = { name, salt, hash: await passwordHash(password, salt), developer: false };
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
        localStorage.setItem(SESSION_KEY, email);
        window.location.href = "profile.html";
      } catch {
        setMessage(signup, "Account creation is unavailable. Please use a modern browser over HTTPS.");
      }
    });
  }

  const signin = document.querySelector("#signin-form");
  if (signin) {
    signin.addEventListener("submit", async event => {
      event.preventDefault();
      const data = new FormData(signin);
      const email = String(data.get("email")).trim().toLowerCase();
      const password = String(data.get("password"));
      const account = readAccounts()[email];
      if (!account) return setMessage(signin, "No matching account was found in this browser.");
      try {
        if (await passwordHash(password, account.salt) !== account.hash) return setMessage(signin, "Incorrect email or password.");
        localStorage.setItem(SESSION_KEY, email);
        window.location.href = "profile.html";
      } catch {
        setMessage(signin, "Sign in is unavailable. Please use a modern browser over HTTPS.");
      }
    });
  }

  const profileName = document.querySelector("#profile-name");
  if (profileName) {
    const email = localStorage.getItem(SESSION_KEY);
    const accounts = readAccounts();
    const account = email && accounts[email];
    if (!account) {
      window.location.replace("signin.html");
      return;
    }
    profileName.textContent = `Name: ${account.name}`;
    document.querySelector("#profile-email").textContent = `Email: ${email}`;
    const roleLabel = document.querySelector("#profile-role");
    const developerButton = document.querySelector("#developer-button");
    const refreshRole = () => {
      roleLabel.textContent = account.developer ? "Role: Developer" : "Role: Member";
      developerButton.textContent = account.developer ? "Developer enabled" : "Make developer";
      developerButton.disabled = account.developer;
    };
    refreshRole();
    developerButton.addEventListener("click", () => {
      account.developer = true;
      accounts[email] = account;
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
      refreshRole();
    });
    document.querySelector("#signout-button").addEventListener("click", () => {
      localStorage.removeItem(SESSION_KEY);
      window.location.href = "index.html";
    });
  }
})();
