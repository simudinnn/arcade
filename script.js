/* --------------------------
   Simple in-memory app state
   -------------------------- */

const appState = {
  mode: "user", // 'user' or 'admin'
  user: {
    name: "Alex",
    checkedIn: false,
    checkInAt: null, // timestamp
    balance: 80,
    violations: 0,
    gameLocked: false,
    gameLockUntil: null // simulated timestamp (not enforced by time)
  },
  friends: [
    { id: "f1", name: "Jamie", balance: 40 },
    { id: "f2", name: "Taylor", balance: 65 },
    { id: "f3", name: "Casey", balance: 15 }
  ],
  machines: [
    {
      id: "m1",
      name: "Neon Air Hockey A1",
      type: "Air Hockey",
      status: "Available",
      reservedByUser: false,
      reservedUntil: null,
      reservedBy: null
    },
    {
      id: "m2",
      name: "Galaxy Darts D2",
      type: "Darts",
      status: "In use",
      reservedByUser: false,
      reservedUntil: "18:00",
      reservedBy: "other"
    },
    {
      id: "m3",
      name: "Retro Pinball P7",
      type: "Pinball",
      status: "Reserved",
      reservedByUser: true,
      reservedUntil: "18:30",
      reservedBy: "me"
    },
    {
      id: "m4",
      name: "VR Racing R3",
      type: "Racing",
      status: "Offline",
      reservedByUser: false,
      reservedUntil: null,
      reservedBy: null
    },
    {
      id: "m5",
      name: "Pool Table B5",
      type: "Pool",
      status: "Maintenance",
      reservedByUser: false,
      reservedUntil: null,
      reservedBy: null
    }
  ],
  reservations: [
    {
      id: "r1",
      machineId: "m3",
      userId: "me",
      from: "17:30",
      to: "18:30",
      status: "Active"
    }
  ],
  recentActivity: [
    { id: "a1", label: "Reserved Retro Pinball P7", time: "Today · 17:20", delta: "-20 credits" },
    { id: "a2", label: "Added 50 credits (Card)", time: "Today · 16:05", delta: "+50 credits" },
    { id: "a3", label: "Checked out", time: "Yesterday · 21:10", delta: "-12 credits (session)" }
  ],
  ui: {
    currentTab: "home", // home | scan | games | wallet
    gamesFilter: "All", // filter for games list
    scanMode: "friend", // friend | machine
    selectedFriendForSend: "f1"
  },
  admin: {
    currentTab: "admin-users" // admin-users | admin-machines | admin-reservations | admin-reports
  }
};

/* Navigation stack for user mode
   each entry: { name, params? } */
let navigationStack = [{ name: "home", params: {} }];

/* --------------------------
   Helpers
   -------------------------- */

function formatCredits(amount) {
  return `${amount} credits`;
}

function getMachineById(id) {
  return appState.machines.find(m => m.id === id);
}

function getReservationsForUser() {
  return appState.reservations.filter(r => r.userId === "me");
}

function getReservationByMachine(machineId) {
  return appState.reservations.find(
    r => r.machineId === machineId && r.userId === "me" && r.status === "Active"
  );
}

function isMachineReservedByOther(machine) {
  if (machine.status !== "Reserved") return false;
  if (machine.reservedBy === "me") return false;
  return true;
}

/* --------------------------
   Navigation
   -------------------------- */

function getCurrentRoute() {
  return navigationStack[navigationStack.length - 1];
}

function navigateTo(name, params = {}) {
  navigationStack.push({ name, params });
  renderApp();
}

function replaceRoute(name, params = {}) {
  navigationStack[navigationStack.length - 1] = { name, params };
  renderApp();
}

function goBack() {
  if (navigationStack.length > 1) {
    navigationStack.pop();
    renderApp();
  }
}

function switchTab(tabName) {
  appState.ui.currentTab = tabName;
  // Reset stack root per tab
  if (tabName === "home") {
    navigationStack = [{ name: "home", params: {} }];
  } else if (tabName === "scan") {
    navigationStack = [{ name: "scan-root", params: {} }];
  } else if (tabName === "games") {
    navigationStack = [{ name: "games-root", params: {} }];
  } else if (tabName === "wallet") {
    navigationStack = [{ name: "wallet-root", params: {} }];
  }
  renderApp();
}

/* --------------------------
   Rendering - main shell
   -------------------------- */

function renderApp() {
  const root = document.getElementById("app");
  if (!root) return;

  // Status time (cosmetic)
  const now = new Date();
  const hours = now.getHours().toString().padStart(2, "0");
  const mins = now.getMinutes().toString().padStart(2, "0");
  const statusTime = document.getElementById("statusTime");
  if (statusTime) {
    statusTime.textContent = `${hours}:${mins}`;
  }

  if (appState.mode === "user") {
    root.innerHTML = renderUserShell();
  } else {
    root.innerHTML = renderAdminShell();
  }
}

/* --------------------------
   User app shell
   -------------------------- */

function renderUserShell() {
  const route = getCurrentRoute();

  const header = renderHeaderForRoute(route);
  const content = renderContentForRoute(route);
  const tabs = renderUserTabs();

  return `
    <div class="app-shell">
      ${header}
      <div class="app-content">
        <div class="screen">
          ${content}
        </div>
      </div>
      ${tabs}
    </div>
  `;
}

function renderHeaderForRoute(route) {
  let title = "Arcade";
  let showBack = navigationStack.length > 1;
  let showProfile = false;

  switch (route.name) {
    case "home":
      title = "Home";
      showBack = false;
      showProfile = true;
      break;
    case "entry-qr":
      title = "Entry QR";
      break;
    case "profile":
      title = "Profile";
      break;
    case "scan-root":
      title = "Scan";
      break;
    case "friend-result":
      title = "Friend Scan";
      break;
    case "machine-result":
      title = "Machine";
      break;
    case "games-root":
      title = "Games";
      break;
    case "machine-details":
      title = "Machine Details";
      break;
    case "wallet-root":
      title = "Wallet";
      break;
    case "wallet-reservations":
      title = "Reservations";
      break;
    case "friends":
      title = "Friends";
      break;
    default:
      title = "Arcade";
  }

  return `
    <header class="app-header">
      <div class="app-header-left">
        ${
          showBack
            ? `<button class="icon-button" data-action="back"><span class="material-icon">‹</span></button>`
            : ""
        }
      </div>
      <div class="app-header-title">${title}</div>
      <div class="app-header-right">
        ${
          showProfile
            ? `<button class="icon-button icon-button-circle" data-action="open-profile">
                 <div class="profile-avatar">${appState.user.name[0]}</div>
               </button>`
            : ""
        }
      </div>
    </header>
  `;
}

function renderUserTabs() {
  const current = appState.ui.currentTab;
  const items = [
    { id: "home", label: "Home", icon: "⌂" },
    { id: "scan", label: "Scan", icon: "◻︎" },
    { id: "games", label: "Games", icon: "★" },
    { id: "wallet", label: "Wallet", icon: "₵" }
  ];
  return `
    <nav class="tab-bar">
      ${items
        .map(
          item => `
          <div class="tab-item ${current === item.id ? "tab-item-active" : ""}" data-tab="${item.id}">
            <div class="tab-icon">${item.icon}</div>
            <div class="tab-label">${item.label}</div>
          </div>
        `
        )
        .join("")}
    </nav>
  `;
}

function renderContentForRoute(route) {
  switch (route.name) {
    case "home":
      return renderHomeScreen();
    case "entry-qr":
      return renderEntryQrScreen();
    case "profile":
      return renderProfileScreen();
    case "scan-root":
      return renderScanScreen();
    case "games-root":
      return renderGamesScreen();
    case "machine-details":
      return renderMachineDetailsScreen(route.params.machineId);
    case "wallet-root":
      return renderWalletScreen();
    case "wallet-reservations":
      return renderWalletReservationsScreen();
    case "friends":
      return renderFriendsScreen();
    default:
      return `<div>Unknown route</div>`;
  }
}

/* --------------------------
   Screen: Home
   -------------------------- */

function renderHomeScreen() {
  const user = appState.user;

  const violations = user.violations;
  const locked = user.gameLocked;

  const recentList = appState.recentActivity
    .map(
      item => `
      <div class="list-item">
        <div class="list-item-main">
          <div class="list-item-title">${item.label}</div>
          <div class="list-item-sub">${item.time}</div>
        </div>
        <div class="list-item-meta">
          <span class="text-xs">${item.delta}</span>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div>
      <!-- Greeting -->
      <div class="row-between m-b-8">
        <div class="col">
          <div class="text-xs">Welcome back</div>
          <div style="font-size:18px;font-weight:600;">${appState.user.name}</div>
        </div>
        <div class="col" style="align-items:flex-end;">
          <div class="badge badge-neutral badge-pill">
            Balance: ${formatCredits(appState.user.balance)}
          </div>
          <button class="btn btn-ghost" data-action="open-friends-link" style="font-size:11px;padding:4px 6px;margin-top:4px;">
            Friends
          </button>
        </div>
      </div>

      <!-- Entry QR card -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Entry QR</div>
          <div class="card-subtitle">Use this at the entrance scanner</div>
        </div>
        <div class="card-body row-between">
          <div class="row" style="flex:1;">
            <div class="qr-preview">QR</div>
            <div class="col" style="margin-left:10px;">
              <span class="text-xs">Status</span>
              <span style="font-size:13px;">Rotating code (simulated)</span>
              <span class="text-xs m-t-4">Tap to view full-screen code.</span>
            </div>
          </div>
          <div style="margin-left:10px;">
            <button class="btn btn-outline btn-large" data-action="open-entry-qr">
              Show QR
            </button>
          </div>
        </div>
      </div>

      <!-- Recent activity -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Recent activity</div>
          <button class="btn btn-ghost" data-action="open-wallet" style="font-size:11px;padding:4px 6px;">
            Wallet
          </button>
        </div>
        <div class="card-body">
          <div class="list">
            ${recentList}
          </div>
        </div>
      </div>

      <!-- Violations summary -->
      <div class="text-xs m-t-8">
        Violations: <strong>${violations}</strong>/3 before temporary game lock (demo only).
      </div>
    </div>
  `;
}

/* --------------------------
   Screen: Entry QR
   -------------------------- */

function renderEntryQrScreen() {
  const statusText = appState.user.checkedIn ? "Currently checked in" : "Currently checked out";
  const statusBadgeClass = appState.user.checkedIn ? "badge-success" : "badge-neutral";
  return `
    <div class="text-center">
      <div class="m-t-12">
        <div class="qr-full" style="margin:0 auto;"></div>
      </div>
      <div class="m-t-12">
        <span class="badge ${statusBadgeClass} badge-pill">${statusText}</span>
      </div>
      <div class="m-t-8 text-xs">
        This QR rotates every few seconds (visualized only).<br>
        Scan at the entrance to toggle your check-in state.
      </div>
    </div>
  `;
}

/* --------------------------
   Screen: Profile
   -------------------------- */

function renderProfileScreen() {
  const u = appState.user;
  return `
    <div>
      <div class="card">
        <div class="card-header">
          <div class="row">
            <div class="profile-avatar" style="width:36px;height:36px;font-size:16px;">${u.name[0]}</div>
            <div class="col">
              <div class="card-title">${u.name}</div>
              <div class="card-subtitle">Member · ID #A42-109</div>
            </div>
          </div>
        </div>
        <div class="card-body col">
          <div class="row-between">
            <span class="text-xs">Current balance</span>
            <span style="font-size:15px;font-weight:600;">${formatCredits(u.balance)}</span>
          </div>
          <div class="row-between">
            <span class="text-xs">Check-in state</span>
            <span>${u.checkedIn ? "Checked In" : "Checked Out"}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">Play permissions</div>
        </div>
        <div class="card-body col">
          <div class="row-between">
            <span class="text-xs">Violations</span>
            <span>${u.violations} / 3</span>
          </div>
          <div class="row-between">
            <span class="text-xs">Game access</span>
            ${
              u.gameLocked
                ? `<span class="text-danger">Locked · 24h (simulated)</span>`
                : `<span class="badge badge-success badge-pill">Allowed</span>`
            }
          </div>
          <div class="text-xs m-t-4">
            Violations only occur when trying to play while checked out.
            No credits are ever removed as penalty in this demo.
          </div>
        </div>
      </div>

      <button class="btn btn-outline btn-block m-t-12" data-action="logout">
        Log out (no-op demo)
      </button>
    </div>
  `;
}

/* --------------------------
   Screen: Scan
   -------------------------- */

function renderScanScreen() {
  const mode = appState.ui.scanMode;
  return `
    <div>
      <div class="camera-frame">
        <div class="col" style="align-items:center;">
          <div style="font-size:14px;font-weight:500;">Camera preview (mock)</div>
          <div class="text-xs m-t-4">Align QR code inside the frame to scan.</div>
        </div>
      </div>

      <div class="row-between m-b-8">
        <div class="segmented">
          <button
            class="${mode === "friend" ? "segmented-active" : ""}"
            data-action="scan-mode"
            data-mode="friend"
          >
            Friend QR
          </button>
          <button
            class="${mode === "machine" ? "segmented-active" : ""}"
            data-action="scan-mode"
            data-mode="machine"
          >
            Machine QR
          </button>
        </div>
        <button class="btn btn-outline" data-action="fake-scan">
          Simulate scan
        </button>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">How it works</div>
        </div>
        <div class="card-body col">
          <div class="text-xs">
            • Scan a <strong>Friend QR</strong> to instantly add them to your friends list.<br>
            • Scan a <strong>Machine QR</strong> to open its details and start or reserve a game.
          </div>
        </div>
      </div>
    </div>
  `;
}

/* --------------------------
   Screen: Games list
   -------------------------- */

function renderGamesScreen() {
  const filter = appState.ui.gamesFilter;
  const machines = appState.machines.filter(m => {
    if (filter === "All") return true;
    if (filter === "Available") return m.status === "Available";
    if (filter === "Reserved") return m.status === "Reserved";
    if (filter === "In use") return m.status === "In use";
    if (filter === "Offline") return m.status === "Offline" || m.status === "Maintenance";
    return true;
  });

  const chipLabels = ["All", "Available", "Reserved", "In use", "Offline"];

  const listHtml = machines
    .map(m => {
      let badgeClass = "badge-neutral";
      if (m.status === "Available") badgeClass = "status-available";
      else if (m.status === "In use") badgeClass = "status-inuse";
      else if (m.status === "Reserved") badgeClass = "status-reserved";
      else badgeClass = "status-offline";

      const reservedLabel = m.reservedByUser ? "Your reservation" : "";
      return `
        <div class="list-item" data-action="open-machine" data-machine-id="${m.id}">
          <div class="list-item-main">
            <div class="list-item-title">${m.name}</div>
            <div class="list-item-sub">${m.type}</div>
            ${
              reservedLabel
                ? `<span class="text-xs" style="color:#22c55e;">${reservedLabel}</span>`
                : ""
            }
          </div>
          <div class="list-item-meta">
            <span class="badge ${badgeClass} badge-pill">${m.status}</span>
            ${
              m.reservedUntil
                ? `<span class="text-xs">Until ${m.reservedUntil}</span>`
                : ""
            }
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <div>
      <div class="search-bar">
        <span style="font-size:12px;color:#9ca3af;margin-right:6px;">🔍</span>
        <input type="text" placeholder="Search machines (demo only)" disabled>
      </div>

      <div class="chip-row">
        ${chipLabels
          .map(
            label => `
              <button
                class="chip ${filter === label ? "chip-active" : ""}"
                data-action="games-filter"
                data-filter="${label}"
              >
                ${label}
              </button>
            `
          )
          .join("")}
      </div>

      <div class="list">
        ${listHtml}
      </div>
    </div>
  `;
}

/* --------------------------
   Screen: Machine details
   -------------------------- */

function renderMachineDetailsScreen(machineId) {
  const m = getMachineById(machineId);
  if (!m) {
    return `<div>Machine not found.</div>`;
  }

  const reservedByOther = isMachineReservedByOther(m);
  const reservedByUser = m.reservedByUser;
  const reservation = getReservationByMachine(m.id);

  let statusBadgeClass = "badge-neutral";
  if (m.status === "Available") statusBadgeClass = "status-available";
  else if (m.status === "In use") statusBadgeClass = "status-inuse";
  else if (m.status === "Reserved") statusBadgeClass = "status-reserved";
  else statusBadgeClass = "status-offline";

  const user = appState.user;
  const locked = user.gameLocked;

  const canPlay =
    !locked &&
    (m.status === "Available" || (m.status === "Reserved" && reservedByUser));
  const canReserve =
    !locked &&
    m.status === "Available" &&
    user.balance >= 20;

  let reservedText = "";
  if (m.status === "Reserved") {
    if (reservedByOther) {
      reservedText = `Reserved until ${m.reservedUntil} (other user)`;
    } else if (reservedByUser) {
      reservedText = `Your reservation · until ${m.reservedUntil}`;
    }
  }

  let lockInfo = "";
  if (locked) {
    lockInfo = `
      <div class="lock-indicator m-t-8">
        Game access locked for 24h (simulated). No games can be started.
      </div>
    `;
  }

  return `
    <div>
      <div class="card">
        <div class="card-header">
          <div>
            <div class="card-title">${m.name}</div>
            <div class="card-subtitle">${m.type}</div>
          </div>
          <span class="badge ${statusBadgeClass} badge-pill">${m.status}</span>
        </div>
        <div class="card-body col">
          <div class="row-between">
            <span class="text-xs">Location</span>
            <span>Zone B · Row 3</span>
          </div>
          <div class="row-between">
            <span class="text-xs">Pricing</span>
            <span>Included in hourly billing</span>
          </div>
          ${
            reservedText
              ? `<div class="text-xs m-t-4">${reservedText}</div>`
              : ""
          }
          ${lockInfo}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div class="card-title">Actions</div>
        </div>
        <div class="card-body col">
          <button
            class="btn btn-primary btn-block"
            data-action="play-machine"
            data-machine-id="${m.id}"
            ${canPlay ? "" : "disabled"}
          >
            Play
          </button>
          <button
            class="btn btn-outline btn-block"
            data-action="reserve-machine"
            data-machine-id="${m.id}"
            ${canReserve ? "" : "disabled"}
          >
            Reserve 1 hour · 20 credits
          </button>
          <div class="text-xs m-t-4">
            You must be <strong>checked in</strong> to start any game.
            Trying to play while checked out will increase your violation count (no credits removed).
          </div>
        </div>
      </div>

      ${
        reservation
          ? `
          <div class="card">
            <div class="card-header">
              <div class="card-title">Your reservation</div>
            </div>
            <div class="card-body col">
              <div class="row-between">
                <span class="text-xs">Time window</span>
                <span>${reservation.from} – ${reservation.to}</span>
              </div>
              <div class="row-between">
                <span class="text-xs">Status</span>
                <span>${reservation.status}</span>
              </div>
            </div>
          </div>
        `
          : ""
      }
    </div>
  `;
}

/* --------------------------
   Screen: Wallet
   -------------------------- */

function renderWalletScreen() {
  const reservations = getReservationsForUser();
  const hasReservations = reservations.length > 0;

  const friendOptions = appState.friends
    .map(
      f => `
      <option value="${f.id}" ${appState.ui.selectedFriendForSend === f.id ? "selected" : ""}>
        ${f.name} · ${formatCredits(f.balance)}
      </option>
    `
    )
    .join("");

  return `
    <div>
      <!-- Balance -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Wallet balance</div>
          <span class="badge badge-info badge-pill">1 credit = 1€</span>
        </div>
        <div class="card-body col">
          <span class="balance-amount">${appState.user.balance}</span>
          <span class="balance-label">Available credits</span>
          <div class="inline-buttons">
            <button class="btn btn-primary" data-action="add-credits-quick">Add credits</button>
            <button class="btn btn-outline" data-action="open-reservations">Reservations</button>
          </div>
        </div>
      </div>

      <!-- Bundles -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Purchase bundles</div>
        </div>
        <div class="card-body">
          <div class="bundle-row">
            ${[5, 10, 20, 50, 100, 200]
              .map(
                amount => `
                <button class="bundle-chip" data-action="buy-bundle" data-amount="${amount}">
                  +${amount} credits
                </button>
              `
              )
              .join("")}
          </div>
          <div class="text-xs m-t-4">
            Tapping a bundle instantly increases your balance (demo only).
          </div>
        </div>
      </div>

      <!-- Redeem code -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Redeem code</div>
        </div>
        <div class="card-body">
          <div class="input-row">
            <input class="input" type="text" placeholder="Enter promo code (demo)" id="redeemCodeInput">
            <button class="btn btn-outline" data-action="redeem-code">Apply</button>
          </div>
          <div class="text-xs m-t-4">
            Any code will add a small amount of credits in this prototype.
          </div>
        </div>
      </div>

      <!-- Send credits -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Send credits</div>
        </div>
        <div class="card-body">
          <div class="text-xs m-b-4">Share your balance with friends (demo only).</div>
          <div class="input-row">
            <select class="input" id="sendCreditsFriendSelect">
              ${friendOptions}
            </select>
          </div>
          <div class="input-row">
            <input class="input" type="number" min="1" placeholder="Amount" id="sendCreditsAmount">
            <button class="btn btn-primary" data-action="send-credits">
              Send
            </button>
          </div>
        </div>
      </div>

      <!-- Reservations summary -->
      <div class="card">
        <div class="card-header">
          <div class="card-title">Reservations</div>
        </div>
        <div class="card-body">
          ${
            hasReservations
              ? `
              <div class="text-xs m-b-4">
                You have <strong>${reservations.length}</strong> upcoming reservation(s).
              </div>
              <button class="btn btn-outline btn-block" data-action="open-reservations">
                View & manage reservations
              </button>
            `
              : `<div class="text-xs">You have no upcoming reservations.</div>`
          }
        </div>
      </div>
    </div>
  `;
}

/* --------------------------
   Screen: Wallet Reservations
   -------------------------- */

function renderWalletReservationsScreen() {
  const reservations = getReservationsForUser();
  if (reservations.length === 0) {
    return `
      <div class="text-center m-t-12">
        <div class="text-xs">You have no upcoming reservations.</div>
      </div>
    `;
  }

  const items = reservations
    .map(r => {
      const m = getMachineById(r.machineId);
      return `
        <div class="list-item">
          <div class="list-item-main">
            <div class="list-item-title">${m ? m.name : "Machine"}</div>
            <div class="list-item-sub">${r.from} – ${r.to}</div>
          </div>
          <div class="list-item-meta">
            <span class="text-xs">${r.status}</span>
            ${
              r.status === "Active"
                ? `<button class="btn btn-outline" data-action="cancel-reservation" data-res-id="${r.id}" style="font-size:11px;padding:4px 8px;">
                     Cancel & refund
                   </button>`
                : ""
            }
          </div>
        </div>
      `;
    })
    .join("");

  return `
    <div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Upcoming reservations</div>
        </div>
        <div class="card-body">
          <div class="list">
            ${items}
          </div>
          <div class="text-xs m-t-4">
            Cancelling refunds the 20 credits in this prototype.
          </div>
        </div>
      </div>
    </div>
  `;
}

/* --------------------------
   Screen: Friends
   -------------------------- */

function renderFriendsScreen() {
  const items = appState.friends
    .map(
      f => `
      <div class="list-item" data-action="send-credits-to-friend" data-friend-id="${f.id}">
        <div class="row">
          <div class="profile-avatar" style="width:26px;height:26px;font-size:13px;">${f.name[0]}</div>
          <div class="list-item-main">
            <div class="list-item-title">${f.name}</div>
            <div class="list-item-sub">Tap to send credits</div>
          </div>
        </div>
        <div class="list-item-meta">
          <span class="text-xs">${formatCredits(f.balance)}</span>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Friends</div>
          <span class="badge badge-neutral badge-pill">Demo list</span>
        </div>
        <div class="card-body">
          <div class="list">
            ${items}
          </div>
        </div>
      </div>
      <div class="text-xs m-t-8">
        New friends are added by scanning their user QR code from the Scan tab (simulated in this prototype).
      </div>
    </div>
  `;
}

/* --------------------------
   Admin shell & screens
   -------------------------- */

function renderAdminShell() {
  const tab = appState.admin.currentTab;
  const header = `
    <header class="app-header">
      <div class="app-header-left"></div>
      <div class="app-header-title">
        Admin
      </div>
      <div class="app-header-right">
        <span class="admin-tag">Sandbox</span>
      </div>
    </header>
 `;

  const content = renderAdminContent(tab);
  const tabs = renderAdminTabs();

  return `
    <div class="app-shell">
      ${header}
      <div class="app-content">
        <div class="screen">
          ${content}
        </div>
      </div>
      ${tabs}
    </div>
  `;
}

function renderAdminTabs() {
  const current = appState.admin.currentTab;
  const items = [
    { id: "admin-users", label: "Users", icon: "👤" },
    { id: "admin-machines", label: "Machines", icon: "🎮" },
    { id: "admin-reservations", label: "Reservations", icon: "⏱" },
    { id: "admin-reports", label: "Reports", icon: "📊" }
  ];
  return `
    <nav class="tab-bar">
      ${items
        .map(
          item => `
          <div class="tab-item ${current === item.id ? "tab-item-active" : ""}" data-admin-tab="${item.id}">
            <div class="tab-icon">${item.icon}</div>
            <div class="tab-label">${item.label}</div>
          </div>
        `
        )
        .join("")}
    </nav>
  `;
}

function renderAdminContent(tab) {
  switch (tab) {
    case "admin-users":
      return renderAdminUsers();
    case "admin-machines":
      return renderAdminMachines();
    case "admin-reservations":
      return renderAdminReservations();
    case "admin-reports":
      return renderAdminReports();
    default:
      return `<div>Admin</div>`;
  }
}

/* Admin: Users */

function renderAdminUsers() {
  return `
    <div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Users</div>
          <span class="badge badge-info badge-pill">Demo only</span>
        </div>
        <div class="card-body admin-list-compact">
          <div class="list">
            <!-- Primary user -->
            <div class="list-item">
              <div class="list-item-main">
                <div class="list-item-title">${appState.user.name} (You)</div>
                <div class="list-item-sub">
                  Balance: ${formatCredits(appState.user.balance)} ·
                  ${appState.user.checkedIn ? "Checked In" : "Checked Out"}
                </div>
              </div>
              <div class="list-item-meta">
                <button class="btn btn-outline" data-action="admin-add-credits" data-target="me" style="font-size:11px;padding:4px 8px;">
                  +10
                </button>
                <button class="btn btn-outline" data-action="admin-force-checkout" data-target="me" style="font-size:11px;padding:4px 8px;">
                  Force checkout
                </button>
              </div>
            </div>

            <!-- Friend users as separate rows -->
            ${appState.friends
              .map(
                f => `
                  <div class="list-item">
                    <div class="list-item-main">
                      <div class="list-item-title">${f.name}</div>
                      <div class="list-item-sub">Friend · Balance: ${formatCredits(f.balance)}</div>
                    </div>
                    <div class="list-item-meta">
                      <button class="btn btn-outline" data-action="admin-add-credits-friend" data-friend-id="${f.id}" style="font-size:11px;padding:4px 8px;">
                        +5
                      </button>
                      <button class="btn btn-outline" data-action="admin-ban-user" data-friend-id="${f.id}" style="font-size:11px;padding:4px 8px;">
                        Ban (demo)
                      </button>
                    </div>
                  </div>
                `
              )
              .join("")}
          </div>
        </div>
      </div>
      <div class="text-xs m-t-8">
        Admin actions are simulated and update the same in-memory state as the user app.
      </div>
    </div>
  `;
}

/* Admin: Machines */

function renderAdminMachines() {
  const list = appState.machines
    .map(
      m => `
      <div class="list-item">
        <div class="list-item-main">
          <div class="list-item-title">${m.name}</div>
          <div class="list-item-sub">${m.type}</div>
        </div>
        <div class="list-item-meta">
          <span class="badge badge-pill ${
            m.status === "Available"
              ? "status-available"
              : m.status === "In use"
              ? "status-inuse"
              : m.status === "Reserved"
              ? "status-reserved"
              : "status-offline"
          }">${m.status}</span>
          <div class="row" style="margin-top:4px;">
            <button class="btn btn-outline" data-action="admin-machine-status" data-id="${m.id}" data-status="Available" style="font-size:10px;padding:3px 6px;">Avail</button>
            <button class="btn btn-outline" data-action="admin-machine-status" data-id="${m.id}" data-status="Offline" style="font-size:10px;padding:3px 6px;">Offline</button>
            <button class="btn btn-outline" data-action="admin-machine-status" data-id="${m.id}" data-status="Maintenance" style="font-size:10px;padding:3px 6px;">Maint</button>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  return `
    <div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Machines</div>
        </div>
        <div class="card-body admin-list-compact">
          <div class="list">
            ${list}
          </div>
        </div>
      </div>
      <div class="text-xs m-t-8">
        Editing machine status here will immediately affect the Games tab in user mode.
      </div>
    </div>
  `;
}

/* Admin: Reservations */

function renderAdminReservations() {
  const items =
    appState.reservations.length === 0
      ? `<div class="text-xs">No reservations in demo.</div>`
      : appState.reservations
          .map(r => {
            const m = getMachineById(r.machineId);
            return `
            <div class="list-item">
              <div class="list-item-main">
                <div class="list-item-title">${m ? m.name : "Machine"}</div>
                <div class="list-item-sub">${r.from} – ${r.to}</div>
              </div>
              <div class="list-item-meta">
                <span class="text-xs">${r.status}</span>
                <button class="btn btn-outline" data-action="admin-cancel-reservation" data-res-id="${r.id}" style="font-size:11px;padding:4px 8px;">
                  Cancel
                </button>
              </div>
            </div>
          `;
          })
          .join("");

  return `
    <div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Reservations</div>
        </div>
        <div class="card-body admin-list-compact">
          <div class="list">
            ${items}
          </div>
        </div>
      </div>
      <div class="text-xs m-t-8">
        Admin can cancel or reassign reservations (assignment is simulated in this prototype).
      </div>
    </div>
  `;
}

/* Admin: Reports */

function renderAdminReports() {
  // Simple fake metrics
  const activeCheckins = appState.user.checkedIn ? 1 : 0;
  const machinesInUse = appState.machines.filter(m => m.status === "In use").length;

  return `
    <div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Key metrics</div>
        </div>
        <div class="card-body">
          <div class="row-between m-b-8">
            <div class="col">
              <span class="text-xs">Credits sold today</span>
              <span style="font-size:16px;font-weight:600;">320</span>
            </div>
            <div class="col">
              <span class="text-xs">Active check-ins</span>
              <span style="font-size:16px;font-weight:600;">${activeCheckins}</span>
            </div>
            <div class="col">
              <span class="text-xs">Machines in use</span>
              <span style="font-size:16px;font-weight:600;">${machinesInUse}</span>
            </div>
          </div>
          <div class="text-xs m-b-4">Hourly credits sold (demo values)</div>
          <div class="chart">
            <div class="chart-bar" style="height:40%;" data-label="12h"></div>
            <div class="chart-bar" style="height:65%;" data-label="13h"></div>
            <div class="chart-bar" style="height:80%;" data-label="14h"></div>
            <div class="chart-bar" style="height:55%;" data-label="15h"></div>
            <div class="chart-bar" style="height:70%;" data-label="16h"></div>
          </div>
        </div>
      </div>
      <div class="text-xs m-t-8">
        All analytics are static and for illustration only.
      </div>
    </div>
  `;
}

/* --------------------------
   Modals & Toasts
   -------------------------- */

let currentModal = null;

function showModal(config) {
  currentModal = config;
  const root = document.getElementById("modal-root");
  if (!root) return;

  const primaryText = config.primaryText || "OK";
  const secondaryText = config.secondaryText;

  root.innerHTML = `
    <div class="modal-backdrop" data-action="modal-backdrop"></div>
    <div class="modal-sheet">
      <div class="modal-title">${config.title || ""}</div>
      <div class="modal-body">${config.body || ""}</div>
      <div class="modal-actions">
        ${
          secondaryText
            ? `<button class="btn btn-ghost btn-block" data-action="modal-secondary">
                 ${secondaryText}
               </button>`
            : ""
        }
        <button class="btn btn-primary btn-block" data-action="modal-primary">
          ${primaryText}
        </button>
      </div>
    </div>
  `;
  root.classList.remove("hidden");
}

function hideModal() {
  currentModal = null;
  const root = document.getElementById("modal-root");
  if (root) {
    root.innerHTML = "";
    root.classList.add("hidden");
  }
}

let toastId = 0;

function showToast(message) {
  const container = document.getElementById("toast-container");
  if (!container) return;
  const id = `toast-${toastId++}`;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  el.dataset.id = id;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    setTimeout(() => {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }, 200);
  }, 2200);
}

/* --------------------------
   Game logic & wallet logic
   -------------------------- */

function simulateCheckInToggle() {
  const user = appState.user;
  user.checkedIn = !user.checkedIn;
  if (user.checkedIn) {
    user.checkInAt = Date.now();
    showToast("Checked in (demo)");
  } else {
    user.checkInAt = null;
    showToast("Checked out (demo)");
  }
  renderApp();
}

function handlePlayMachine(machineId) {
  const user = appState.user;
  const m = getMachineById(machineId);
  if (!m) return;

  if (user.gameLocked) {
    showModal({
      title: "Game access locked",
      body:
        "Game access is locked for 24 hours (simulated) due to repeated violations. " +
        "You can still check in/out and manage your wallet.",
      primaryText: "Got it"
    });
    return;
  }

  if (!user.checkedIn) {
    // Count violation
    user.violations += 1;
    let body =
      "You must be checked in at the venue before starting any game.\n\n" +
      `Violation count: ${user.violations} / 3 (no credits removed).`;

    if (user.violations >= 3) {
      user.gameLocked = true;
      user.gameLockUntil = null; // purely simulated
      body +=
        "<br><br><strong>Game access locked for 24 hours (simulated).</strong>";
    }

    showModal({
      title: "Check in required",
      body,
      primaryText: "Close"
    });
    renderApp();
    return;
  }

  // Simulate loading then success
  showModal({
    title: "Starting game…",
    body: "Connecting to machine and reserving a slot (simulated).",
    primaryText: "OK"
  });

  // Change machine status to In use
  m.status = "In use";
  m.reservedByUser = false;
  m.reservedUntil = null;

  // Clear any reservation
  const res = getReservationByMachine(m.id);
  if (res) {
    res.status = "Consumed";
  }

  // After small timeout, close modal and show toast
  setTimeout(() => {
    hideModal();
    showToast("Game started (demo).");
    renderApp();
  }, 600);
}

function handleReserveMachine(machineId) {
  const user = appState.user;
  const m = getMachineById(machineId);
  if (!m) return;
  if (user.balance < 20) {
    showModal({
      title: "Not enough credits",
      body: "You need at least 20 credits to make a reservation.",
      primaryText: "OK"
    });
    return;
  }

  // Deduct credits
  user.balance -= 20;

  // Simple fake time window
  const from = "Now";
  const to = "In 1 hour";

  const reservation = {
    id: "r" + (appState.reservations.length + 1),
    machineId: m.id,
    userId: "me",
    from,
    to,
    status: "Active"
  };
  appState.reservations.push(reservation);

  m.status = "Reserved";
  m.reservedByUser = true;
  m.reservedBy = "me";
  m.reservedUntil = to;

  showToast("Reserved for 1 hour · 20 credits (demo).");
  renderApp();
}

function handleCancelReservation(resId) {
  const res = appState.reservations.find(r => r.id === resId);
  if (!res) return;
  res.status = "Cancelled";

  // Refund 20 credits
  appState.user.balance += 20;

  const m = getMachineById(res.machineId);
  if (m) {
    m.status = "Available";
    m.reservedByUser = false;
    m.reservedBy = null;
    m.reservedUntil = null;
  }

  showToast("Reservation cancelled · 20 credits refunded (demo).");
  renderApp();
}

/* --------------------------
   Wallet interactions
   -------------------------- */

function handleBuyBundle(amount) {
  appState.user.balance += amount;
  appState.recentActivity.unshift({
    id: "a" + (appState.recentActivity.length + 1),
    label: `Bundle purchase: +${amount} credits`,
    time: "Just now",
    delta: `+${amount} credits`
  });
  showToast(`Added ${amount} credits (demo).`);
  renderApp();
}

function handleRedeemCode() {
  const input = document.getElementById("redeemCodeInput");
  const code = input ? input.value.trim() : "";
  const add = 5; // small static bonus
  appState.user.balance += add;
  if (input) input.value = "";
  showToast(`Code applied · +${add} credits (demo).`);
  renderApp();
}

function handleSendCredits(targetFriendId, amount) {
  const amt = Number(amount);
  if (!amt || amt <= 0) {
    showToast("Enter a positive amount.");
    return;
  }
  if (appState.user.balance < amt) {
    showToast("Not enough credits.");
    return;
  }
  const friend = appState.friends.find(f => f.id === targetFriendId);
  if (!friend) {
    showToast("Friend not found.");
    return;
  }

  appState.user.balance -= amt;
  friend.balance += amt;
  showToast(`Sent ${amt} credits to ${friend.name} (demo).`);
  renderApp();
}

/* --------------------------
   Admin actions
   -------------------------- */

function adminAddCredits(target) {
  if (target === "me") {
    appState.user.balance += 10;
    showToast("Admin: +10 credits to user.");
  }
  renderApp();
}

function adminAddCreditsToFriend(friendId) {
  const f = appState.friends.find(fr => fr.id === friendId);
  if (!f) return;
  f.balance += 5;
  showToast(`Admin: +5 credits to ${f.name}.`);
  renderApp();
}

function adminForceCheckout(target) {
  if (target === "me") {
    appState.user.checkedIn = false;
    appState.user.checkInAt = null;
    showToast("Admin: user forced to check out.");
  }
  renderApp();
}

function adminBanUser(friendId) {
  const f = appState.friends.find(fr => fr.id === friendId);
  if (!f) return;
  showModal({
    title: "Ban (simulated)",
    body: `In a real system, ${f.name} would be restricted from checking in or playing.\nThis is a visual-only demo.`,
    primaryText: "OK"
  });
}

function adminSetMachineStatus(machineId, status) {
  const m = getMachineById(machineId);
  if (!m) return;
  m.status = status;
  if (status !== "Reserved") {
    m.reservedByUser = false;
    m.reservedBy = null;
    m.reservedUntil = null;
  }
  showToast(`Machine set to ${status} (demo).`);
  renderApp();
}

function adminCancelReservation(resId) {
  const res = appState.reservations.find(r => r.id === resId);
  if (!res) return;
  res.status = "Cancelled (admin)";
  const m = getMachineById(res.machineId);
  if (m) {
    m.status = "Available";
    m.reservedByUser = false;
    m.reservedBy = null;
    m.reservedUntil = null;
  }
  showToast("Admin: reservation cancelled.");
  renderApp();
}

/* --------------------------
   Event wiring
   -------------------------- */

function initEventHandlers() {
  const appRoot = document.getElementById("app");
  if (!appRoot) return;

  // Global delegation for clicks inside app
  appRoot.addEventListener("click", event => {
    const target = event.target;
    const tabEl = target.closest("[data-tab]");
       const adminTabEl = target.closest("[data-admin-tab]");
    const actionEl = target.closest("[data-action]");

    if (tabEl) {
      const tabId = tabEl.getAttribute("data-tab");
      if (tabId) {
        switchTab(tabId);
      }
      return;
    }

    if (adminTabEl) {
      const tabId = adminTabEl.getAttribute("data-admin-tab");
      if (tabId) {
        appState.admin.currentTab = tabId;
        renderApp();
      }
      return;
    }

    if (!actionEl) return;
    const action = actionEl.getAttribute("data-action");

    // Back button
    if (action === "back") {
      goBack();
      return;
    }

    // Profile / friends / wallet shortcuts
    if (action === "open-profile") {
      navigateTo("profile");
      return;
    }

    if (action === "open-friends-link") {
      navigateTo("friends");
      return;
    }

    if (action === "open-wallet") {
      switchTab("wallet");
      return;
    }

    if (action === "toggle-checkin") {
      simulateCheckInToggle();
      return;
    }

    if (action === "open-entry-qr") {
      navigateTo("entry-qr");
      return;
    }

    // Scan tab actions
    if (action === "scan-mode") {
      const mode = actionEl.getAttribute("data-mode");
      appState.ui.scanMode = mode === "machine" ? "machine" : "friend";
      renderApp();
      return;
    }

    if (action === "fake-scan") {
      if (appState.ui.scanMode === "friend") {
        // Simulate friend added
        showModal({
          title: "Friend added",
          body:
            "You scanned a Friend QR.\n\n" +
            "Friend ‘Morgan’ has been added to your list (simulated).",
          primaryText: "OK",
          secondaryText: "View friends",
          onPrimary: () => {
            hideModal();
          },
          onSecondary: () => {
            hideModal();
            navigateTo("friends");
          }
        });
      } else {
        // Machine scan: just open a random machine details
        const machines = appState.machines;
        const random = machines[Math.floor(Math.random() * machines.length)];
        navigateTo("machine-details", { machineId: random.id });
      }
      return;
    }

    // Games
    if (action === "games-filter") {
      const filter = actionEl.getAttribute("data-filter");
      appState.ui.gamesFilter = filter;
      renderApp();
      return;
    }

    if (action === "open-machine") {
      const id = actionEl.getAttribute("data-machine-id");
      if (id) navigateTo("machine-details", { machineId: id });
      return;
    }

    if (action === "play-machine") {
      const id = actionEl.getAttribute("data-machine-id");
      if (id) handlePlayMachine(id);
      return;
    }

    if (action === "reserve-machine") {
      const id = actionEl.getAttribute("data-machine-id");
      if (id) handleReserveMachine(id);
      return;
    }

    // Wallet
    if (action === "add-credits-quick") {
      handleBuyBundle(20);
      return;
    }

    if (action === "buy-bundle") {
      const amount = Number(actionEl.getAttribute("data-amount"));
      handleBuyBundle(amount);
      return;
    }

    if (action === "redeem-code") {
      handleRedeemCode();
      return;
    }

    if (action === "open-reservations") {
      navigateTo("wallet-reservations");
      return;
    }

    if (action === "cancel-reservation") {
      const id = actionEl.getAttribute("data-res-id");
      if (id) handleCancelReservation(id);
      return;
    }

    if (action === "send-credits") {
      const friendSelect = document.getElementById("sendCreditsFriendSelect");
      const amountInput = document.getElementById("sendCreditsAmount");
      if (!friendSelect || !amountInput) return;
      const friendId = friendSelect.value;
      const amount = amountInput.value;
      handleSendCredits(friendId, amount);
      amountInput.value = "";
      return;
    }

    // Friends
    if (action === "send-credits-to-friend") {
      const friendId = actionEl.getAttribute("data-friend-id");
      const friend = appState.friends.find(f => f.id === friendId);
      if (!friend) return;
      showModal({
        title: "Send credits",
        body: `In the Wallet tab you can send credits directly to ${friend.name} (demo).`,
        primaryText: "Open wallet",
        secondaryText: "Close",
        onPrimary: () => {
          hideModal();
          switchTab("wallet");
        },
        onSecondary: () => {
          hideModal();
        }
      });
      return;
    }

    // Profile
    if (action === "logout") {
      showToast("Logout is not implemented in this prototype.");
      return;
    }

    // Admin actions
    if (action === "admin-add-credits") {
      const tgt = actionEl.getAttribute("data-target");
      adminAddCredits(tgt);
      return;
    }

    if (action === "admin-force-checkout") {
      const tgt = actionEl.getAttribute("data-target");
      adminForceCheckout(tgt);
      return;
    }

    if (action === "admin-add-credits-friend") {
      const friendId = actionEl.getAttribute("data-friend-id");
      adminAddCreditsToFriend(friendId);
      return;
    }

    if (action === "admin-ban-user") {
      const friendId = actionEl.getAttribute("data-friend-id");
      adminBanUser(friendId);
      return;
    }

    if (action === "admin-machine-status") {
      const id = actionEl.getAttribute("data-id");
      const status = actionEl.getAttribute("data-status");
      adminSetMachineStatus(id, status);
      return;
    }

    if (action === "admin-cancel-reservation") {
      const id = actionEl.getAttribute("data-res-id");
      adminCancelReservation(id);
      return;
    }
  });

  // Modal events (global on modal root)
  const modalRoot = document.getElementById("modal-root");
  if (modalRoot) {
    modalRoot.addEventListener("click", event => {
      const target = event.target;
      const actionEl = target.closest("[data-action]");
      if (!actionEl) return;
      const action = actionEl.getAttribute("data-action");

      if (action === "modal-backdrop") {
        hideModal();
        return;
      }

      if (action === "modal-primary") {
        const cfg = currentModal;
        hideModal();
        if (cfg && typeof cfg.onPrimary === "function") {
          cfg.onPrimary();
        }
        return;
      }

      if (action === "modal-secondary") {
        const cfg = currentModal;
        hideModal();
        if (cfg && typeof cfg.onSecondary === "function") {
          cfg.onSecondary();
        }
        return;
      }
    });
  }

  // Mode toggle (outside app root)
  const modeToggle = document.getElementById("modeToggle");
  if (modeToggle) {
    modeToggle.addEventListener("change", e => {
      const checked = e.target.checked;
      appState.mode = checked ? "admin" : "user";
      // When switching back to user, reset to Home
      if (appState.mode === "user") {
        appState.ui.currentTab = "home";
        navigationStack = [{ name: "home", params: {} }];
      }
      renderApp();
    });
  }
}

/* --------------------------
   Initialization
   -------------------------- */

document.addEventListener("DOMContentLoaded", () => {
  // Initial render
  renderApp();
  // Wire handlers
  initEventHandlers();

  // Light timer to update session/time display while checked in
  setInterval(() => {
    if (appState.user.checkedIn) {
      renderApp();
    }
  }, 30000);
});
