/* Lifeway.com account switching prototype (Option 2 / Revised).
   Renders the shared header, account pill + dropdown, side nav and breadcrumb
   from the <body> data attributes:
     data-mode="individual" | "church"
     data-page="order-history" | "digital-library" | "profile" | "church-profile" | "billing"
   Each page is its own URL so Maze can track every step.
   Add ?menu=open to a URL to load the page with the account dropdown open. */
(function () {
  "use strict";

  var USER = { name: "John Doe", initials: "JD" };
  var CHURCH = { name: "First Baptist Church of Nashville" };

  var PAGE_TITLES = {
    "order-history": "Order History",
    "digital-library": "Digital Library",
    "profile": "Profile",
    "church-profile": "Church Profile",
    "billing": "Billing"
  };

  // Menu content from the Figma "Option 2 revised" design (Option C – me / Option C – church).
  var MENUS = {
    individual: {
      shoppingFor: USER.name,
      avatar: '<span class="avatar avatar--lg avatar--user t-detail-s-strong" aria-hidden="true">' + USER.initials + '</span>',
      groups: [
        { label: "My account", links: [
          { text: "Order History", page: "order-history" },
          { text: "Autoship" },
          { text: "Subscriptions" },
          { text: "Payment Methods" },
          { text: "Addresses" },
          { text: "Account Settings", page: "profile" }
        ]},
        { label: "My Lifeway", links: [
          { text: "Digital Library", page: "digital-library" },
          { text: "Bible" },
          { text: "Redeem Code" }
        ]}
      ],
      switchTo: {
        title: CHURCH.name, sub: "Church orders",
        avatar: '<span class="avatar avatar--md avatar--church" aria-hidden="true"><i class="fa-regular fa-church"></i></span>',
        href: "../church/order-history.html"
      }
    },
    church: {
      shoppingFor: CHURCH.name,
      avatar: '<span class="avatar avatar--lg avatar--church" aria-hidden="true"><i class="fa-regular fa-church"></i></span>',
      groups: [
        { label: "Church account", links: [
          { text: "Order History", page: "order-history" },
          { text: "Autoship" },
          { text: "Subscriptions" },
          { text: "Billing & Invoices", page: "billing" },
          { text: "Addresses" },
          { text: "Church Details", page: "church-profile" }
        ]},
        { label: "My Lifeway", links: [
          { text: "Digital Library", page: "digital-library" },
          { text: "Bible" },
          { text: "Redeem Code" }
        ]}
      ],
      switchTo: {
        title: "Myself", sub: "Personal orders",
        avatar: '<span class="avatar avatar--md avatar--user" aria-hidden="true">' + USER.initials + '</span>',
        href: "../individual/order-history.html"
      }
    }
  };

  var body = document.body;
  var mode = body.getAttribute("data-mode");
  var page = body.getAttribute("data-page");
  var menu = MENUS[mode];

  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

  // ---------------------------------------------------------------- menu
  // context: "dropdown" (card) or "side" (flat side nav)
  function menuHTML(context) {
    var switchHref = menu.switchTo.href + (context === "dropdown" ? "?menu=open" : "");
    var html = '<div class="menu' + (context === "dropdown" ? " menu--card" : "") + '">';
    html += '<div class="menu__shopping">' + menu.avatar +
      '<div><div class="menu__eyebrow">Shopping for</div><div class="menu__name">' + esc(menu.shoppingFor) + '</div></div></div>';
    menu.groups.forEach(function (g) {
      html += '<div class="menu__group"><div class="menu__group-label">' + esc(g.label) + '</div><div class="menu__links">';
      g.links.forEach(function (l) {
        if (l.page && l.page === page) {
          html += '<a class="menu__link" aria-current="page" href="' + l.page + '.html">' + esc(l.text) + '</a>';
        } else if (l.page) {
          html += '<a class="menu__link" href="' + l.page + '.html">' + esc(l.text) + '</a>';
        } else {
          html += '<a class="menu__link" href="#" data-noop>' + esc(l.text) + '</a>';
        }
      });
      html += '</div></div>';
    });
    html += '<div class="menu__group"><div class="menu__group-label">Switch account</div>' +
      '<a class="menu__tile" href="' + switchHref + '" data-switch>' + menu.switchTo.avatar +
      '<span><span class="menu__tile-title" style="display:block">' + esc(menu.switchTo.title) + '</span>' +
      '<span class="menu__tile-sub">' + esc(menu.switchTo.sub) + '</span></span></a></div>';
    html += '<div class="menu__divider" role="separator"></div>';
    html += '<div class="menu__you"><span class="avatar avatar--md avatar--neutral" aria-hidden="true">' + USER.initials + '</span>' +
      '<span class="menu__you-text"><span class="menu__you-name">' + USER.name + '</span><span class="menu__you-meta">Signed in</span></span>' +
      '<a class="menu__signout" href="#" data-noop><i class="fa-regular fa-arrow-right-from-bracket" aria-hidden="true"></i><span>Sign out</span></a></div>';
    html += '</div>';
    return html;
  }

  // ---------------------------------------------------------------- header
  function pillHTML() {
    if (mode === "church") {
      return '<button class="pill pill--church" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="account-dropdown">' +
        '<span class="pill__avatar pill__avatar--church" aria-hidden="true"><i class="fa-regular fa-church"></i></span>' +
        '<span class="pill__name">' + esc(CHURCH.name) + '</span>' +
        '<img src="../assets/icons/pill-chevron.svg" width="12" height="7" alt=""></button>';
    }
    return '<button class="pill" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="account-dropdown">' +
      '<span class="pill__avatar pill__avatar--user" aria-hidden="true"><i class="fa-solid fa-user"></i></span>' +
      '<span class="pill__name">' + esc(USER.name) + '</span>' +
      '<img src="../assets/icons/pill-chevron.svg" width="12" height="7" alt=""></button>';
  }

  var NAV = ["Bibles", "Bible Studies", "Books", "Digital Media", "Ministries", "Camps & Events", "For Churches"];

  function headerHTML() {
    var nav = NAV.map(function (t, i) {
      return '<a class="main-nav__item' + (i === NAV.length - 1 ? " main-nav__item--bold" : "") + '" href="#" data-noop>' +
        '<img src="../assets/icons/chevron-down.svg" width="16" height="9" alt=""><span>' + esc(t) + '</span></a>';
    }).join("");
    return '<div class="promo">Free shipping is now available through Equip &amp; Save on eligible orders of $100 or more. Learn More</div>' +
      '<header class="header"><div class="header__row">' +
      '<a class="header__logo" href="#" data-noop aria-label="Lifeway home"><img src="../assets/icons/logo.svg" width="135" height="39" alt="Lifeway"></a>' +
      '<div class="header__search" role="search"><span>Search by title, author, isbn, etc.</span><img src="../assets/icons/search.svg" width="24" height="24" alt=""></div>' +
      '<div class="account" id="account">' + pillHTML() +
      '<div class="dropdown" id="account-dropdown" hidden>' + menuHTML("dropdown") + '</div></div>' +
      '<a class="header__cart" href="#" data-noop aria-label="Cart"><img src="../assets/icons/cart.svg" width="32" height="28" alt=""></a>' +
      '</div><div class="header__nav-row"><nav class="main-nav" aria-label="Main">' + nav + '</nav>' +
      '<a class="gift-card" href="#" data-noop><img src="../assets/icons/gift-card.svg" width="20" height="17" alt="">Gift Cards</a></div></header>';
  }

  function breadcrumbHTML() {
    var root = mode === "church" ? CHURCH.name : "My Account";
    return '<a href="order-history.html">' + esc(root) + '</a><i class="fa-regular fa-chevron-right" aria-hidden="true"></i><span aria-current="page">' + PAGE_TITLES[page] + '</span>';
  }


  // ---------------------------------------------------------------- footer
  // Cornerstone "Footer Variable - Organism" (Device=Desktop).
  function footerHTML() {
    function col(title, links) {
      return '<div class="footer__col"><div class="t-title-m">' + title + '</div><div class="footer__links">' +
        links.map(function (l) { return l === "Live Chat!" ? '<a href="#" data-noop class="t-label-m footer__chat">' + l + '</a>' : '<a href="#" data-noop class="t-label-s">' + esc(l) + '</a>'; }).join("") + '</div></div>';
    }
    var values = ["TREASURE BIBLICAL TRUTH", "CARE ABOUT CHARACTER", "BE BETTER TOGETHER", "CREATE CUSTOMER DELIGHT", "CHART WHAT'S NEXT"];
    return '<footer class="footer"><div class="footer__inner">' +
      '<div class="footer__s1">' +
        col("About Lifeway", ["About Us", "Contact Us", "Careers", "Newsroom", "Licensing & Permissions", "Privacy Policy", "Terms of Use", "Product Submission", "Writing for Lifeway", "Find an Authorized Dealer"]) +
        col("My Account", ["My Orders", "My Downloads", "Shipping Rates", "Return Policy", "Gift Cards", "Help", "Live Chat!"]) +
        col("Digital Resources", ["Ministry Grid", "Lifeway Worship", "Kid Event Pro", "Downloads", "Simulcast Management", "Lifeway eBooks", "SmallGroup.com"]) +
        '<div class="footer__news"><div class="stack-md-12"><div class="t-title-m">Don’t Miss a Thing!</div>' +
          '<div class="footer__fields"><div class="text-field">First Name</div><div class="text-field">Last Name</div><div class="text-field text-field--full">Email Address</div></div>' +
          '<div><a href="#" data-noop class="btn btn--primary">Sign Up</a></div></div>' +
          '<div class="footer__social"><a href="#" data-noop aria-label="Facebook"><i class="fa-brands fa-facebook"></i></a><a href="#" data-noop aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a><a href="#" data-noop aria-label="X"><i class="fa-brands fa-x-twitter"></i></a><a href="#" data-noop aria-label="YouTube"><i class="fa-brands fa-youtube"></i></a></div></div>' +
      '</div><div class="footer__divider"></div>' +
      '<div class="footer__s2"><div class="footer__s2-text"><div class="t-display-s-strong">we’re here for you</div><div class="t-body-s">Your family. Your Bible study. Your community. You are the church, and Lifeway is here to serve you with biblical resources for everything life brings your way.</div></div>' +
        '<img src="../assets/img/footer-130-years.png" width="240" height="240" alt="130 years">' +
        '<div class="footer__s2-text"><div class="t-display-s-strong">we’re here for the church</div><div class="t-body-s">Behind every support specialist, Bible study editor, graphic designer, and accountant is a Sunday School teacher, kids volunteer, or small group leader. And we’re all in it for the same reason—to fuel the church’s mission of making disciples.</div></div></div>' +
      '<div class="footer__divider"></div>' +
      '<div class="stack-lg"><div class="t-headline-l-strong">GUIDED BY OUR VALUES</div><div class="footer__values">' +
        values.map(function (v) { return '<div class="footer__value"><img src="../assets/img/footer-value-icon.png" width="25" height="25" alt=""><span class="t-body-s">' + v + '</span></div>'; }).join("") + '</div></div>' +
      '<div class="footer__divider"></div>' +
      '<div class="footer__copyright"><img src="../assets/img/footer-logo.png" width="100" height="38" alt="Lifeway"><span class="t-detail-s">© 2001–2026 Lifeway Christian Resources</span></div>' +
      '</div></footer>';
  }

  // ---------------------------------------------------------------- render
  document.getElementById("site-header").innerHTML = headerHTML();
  document.getElementById("breadcrumb").innerHTML = breadcrumbHTML();
  document.getElementById("side-nav").innerHTML = menuHTML("side");
  document.querySelector(".page").insertAdjacentHTML("beforeend", footerHTML());

  // ---------------------------------------------------------------- dropdown behavior
  var account = document.getElementById("account");
  var pill = account.querySelector(".pill");
  var dropdown = document.getElementById("account-dropdown");
  var blanket = null;

  function openMenu() {
    if (!blanket) {
      blanket = document.createElement("div");
      blanket.className = "blanket";
      blanket.addEventListener("click", closeMenu);
      document.body.appendChild(blanket);
    }
    dropdown.hidden = false;
    account.classList.add("account--open");
    pill.setAttribute("aria-expanded", "true");
  }
  function closeMenu() {
    dropdown.hidden = true;
    account.classList.remove("account--open");
    pill.setAttribute("aria-expanded", "false");
    if (blanket) { blanket.remove(); blanket = null; }
  }
  pill.addEventListener("click", function () { dropdown.hidden ? openMenu() : closeMenu(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !dropdown.hidden) { closeMenu(); pill.focus(); } });

  // Links with no page yet do nothing (hover only), like the Figma prototype.
  document.addEventListener("click", function (e) {
    var a = e.target.closest("[data-noop]");
    if (a) e.preventDefault();
  });

  if (new URLSearchParams(window.location.search).get("menu") === "open") openMenu();
})();
