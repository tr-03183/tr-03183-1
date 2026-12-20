// Profile filter: the select in the header hides all controls (sections with a class Profile_<ProfileName>)
// that do not belong to the selected profile, and their entries in the navigation. The selection is kept
// in the local storage, so it applies to all pages.
(function () {
  var KEY = "tr-03183-profile";

  function stored() {
    try {
      return window.localStorage.getItem(KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function store(value) {
    try {
      window.localStorage.setItem(KEY, value);
    } catch (e) {
      /* ignore */
    }
  }

  function apply(profile) {
    var cls = "Profile_" + profile.replace(/\s+/g, "_");
    var article = document.querySelector("article.doc");
    if (!article) return;

    article.querySelectorAll('[class*="Profile_"]').forEach(function (section) {
      var hidden = profile !== "" && !section.classList.contains(cls);
      section.hidden = hidden;
      section.classList.toggle("profile-hidden", hidden);
    });

    // groups without a visible control are hidden (innermost first)
    var groups = Array.prototype.slice.call(article.querySelectorAll(".control-group")).reverse();
    groups.forEach(function (group) {
      var controls = group.querySelectorAll(".control");
      var hidden = controls.length > 0 && !Array.prototype.some.call(controls, function (control) { return !control.hidden; });
      group.hidden = hidden;
      group.classList.toggle("profile-hidden", hidden);
    });

    // navigation entries of the page outline (see toc-in-nav.js)
    document.querySelectorAll(".page-toc-item > a[href^='#']").forEach(function (link) {
      var heading = document.getElementById(decodeURIComponent(link.getAttribute("href").substring(1)));
      var hidden = heading !== null && heading.closest(".profile-hidden") !== null;
      link.parentElement.hidden = hidden;
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var select = document.getElementById("bsi-profile-select");
    if (!select) return;

    var value = stored();
    if (!Array.prototype.some.call(select.options, function (o) { return o.value === value; })) {
      value = "";
    }
    select.value = value;
    apply(value);

    select.addEventListener("change", function () {
      store(select.value);
      apply(select.value);
    });
  });
})();
