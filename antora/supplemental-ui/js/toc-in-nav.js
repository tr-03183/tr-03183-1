// Moves the page table of contents (article headings) into the navigation,
// nested below the nav item of the current page.
document.addEventListener("DOMContentLoaded", function () {
  var current = document.querySelector(".nav-item.is-current-page");
  var article = document.querySelector("article.doc");
  if (!current || !article) return;
  var headings = article.querySelectorAll("h2[id], h3[id]");
  if (!headings.length) return;
  var ul = document.createElement("ul");
  ul.className = "nav-list page-toc";
  var links = [];
  var first = true;

  headings.forEach(function (h) {
    if (first) {
      current.href = "#" + h.id;
      first = false;
    } else {
      var li = document.createElement("li");
      li.className =
        "nav-item page-toc-item page-toc-" + h.tagName.toLowerCase();
      li.setAttribute("data-depth", h.tagName === "H2" ? "1" : "2");
      var a = document.createElement("a");
      a.className = "nav-link";
      a.href = "#" + h.id;
      a.textContent = h.textContent.replace(
        /^\s*\d+(\.\d+)*\.?\s+(?=\D)/,
        function (m) {
          return m;
        },
      );
      li.appendChild(a);
      ul.appendChild(li);
      links.push({ li: li, h: h });
    }
  });
  current.appendChild(ul);
  current.classList.add("is-active");

  function spy() {
    var active = links[0];
    links.forEach(function (l) {
      if (l.h.getBoundingClientRect().top <= 100) active = l;
    });
    links.forEach(function (l) {
      l.li.classList.toggle("is-current-heading", l === active);
    });
  }
  window.addEventListener("scroll", spy, { passive: true });
  spy();
});
