// Fades blocks in as they scroll into view (Lovable's Reveal component, without React).
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var hidden = ['translate-y-6', 'opacity-0'];
  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove.apply(entry.target.classList, hidden);
        entry.target.setAttribute('data-reveal', 'shown');
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: '0px 0px -6% 0px' }
  );
  document.querySelectorAll('[data-reveal]').forEach(function (element) {
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.classList.add.apply(element.classList, hidden);
    element.setAttribute('data-reveal', 'hidden');
    observer.observe(element);
  });
})();
