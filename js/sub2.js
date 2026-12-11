/* 섹션1 이벤트 카드 스크롤 등장 */
// 화면에 들어온 이벤트 카드를 한 번만 표시하고 모션 감소 설정을 반영한다.
(() => {
    const items = [...document.querySelectorAll('.event-list-grid > li')];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!items.length || reducedMotion.matches || !('IntersectionObserver' in window)) return;

    // 카드가 화면에 들어오면 등장 효과를 시작하고 관찰을 끝낸다.
    function revealVisibleCards(entries) {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const card = entry.target.querySelector('.event-card');
            card.classList.remove('is-awaiting-reveal');
            card.classList.add('is-revealed');
            observer.unobserve(entry.target);
        });
    }

    const observer = new IntersectionObserver(revealVisibleCards, { threshold: .08 });
    items.forEach((item) => {
        item.querySelector('.event-card').classList.add('is-awaiting-reveal');
        observer.observe(item);
    });

    // 모션 감소 설정을 켜면 대기 중인 카드를 즉시 표시한다.
    function handleMotionChange(event) {
        if (!event.matches) return;
        observer.disconnect();
        items.forEach((item) => {
            item.querySelector('.event-card').classList.remove('is-awaiting-reveal', 'is-revealed');
        });
    }

    reducedMotion.addEventListener('change', handleMotionChange);
})();

/* 섹션1 이벤트 원본 포스터 팝업 */
// 포스터 링크에 원본 이미지 팝업을 연결하고 닫힌 뒤 포커스를 복원한다.
(() => {
    const list = document.querySelector('.event-list-grid');
    const dialog = document.querySelector('#event-poster-dialog');
    if (!list || !dialog || typeof dialog.showModal !== 'function') return;

    const image = dialog.querySelector('.event-poster-original');
    const closeButton = dialog.querySelector('.event-poster-close');
    let opener = null;
    let hoveredCard = null;

    // 선택한 포스터의 원본을 비율에 맞춰 표시하고 배경 스크롤을 잠근다.
    function openPoster(event) {
        const trigger = event.target.closest('.event-card-image');
        if (!trigger || !list.contains(trigger) || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        opener = trigger;
        const root = document.documentElement;
        root.style.setProperty('--event-scrollbar-width', `${window.innerWidth - root.clientWidth}px`);
        const card = trigger.closest('.event-card');
        if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && card.matches(':hover')) {
            hoveredCard = card;
            hoveredCard.classList.add('is-poster-open');
        }
        image.src = trigger.href;
        image.alt = trigger.querySelector('img').alt;
        dialog.setAttribute('aria-label', trigger.getAttribute('aria-label'));
        dialog.showModal();
        document.documentElement.classList.add('has-event-poster');
    }

    // 닫기 버튼을 누르면 원본 포스터 팝업을 닫는다.
    function closePoster() {
        dialog.close();
    }

    // 팝업 영역 바깥의 어두운 배경을 클릭했을 때만 닫는다.
    function closeOnBackdrop(event) {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closePoster();
    }

    // 버튼, 배경 클릭, Esc로 팝업이 닫히면 스크롤과 포커스를 복원한다.
    function restorePosterPage() {
        document.documentElement.classList.remove('has-event-poster');
        document.documentElement.style.removeProperty('--event-scrollbar-width');
        hoveredCard?.classList.remove('is-poster-open');
        hoveredCard = null;
        image.removeAttribute('src');
        image.alt = '';
        opener?.focus({ preventScroll: true });
        opener = null;
    }

    /* 이벤트 포스터 팝업 이벤트 */
    list.addEventListener('click', openPoster);
    closeButton.addEventListener('click', closePoster);
    dialog.addEventListener('click', closeOnBackdrop);
    dialog.addEventListener('close', restorePosterPage);
})();
