/* 매장 소개와 안내 스크롤 등장 */
// 화면에 들어온 사진과 글, 매장 정보를 한 번씩 순서대로 표시한다.
(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || !('IntersectionObserver' in window)) return;

    const targets = [...document.querySelectorAll('.store-story-photo, .store-story-copy, .store-guide-heading, .store-guide-map, .store-guide-location, .store-guide-detail')];
    const observer = new IntersectionObserver(handleIntersection, { threshold: .12 });
    const firstPhoto = document.querySelector('.store-story-hello .store-story-photo');
    const stackedLayout = window.matchMedia('(max-width: 768px)');

    // 첫 폴라로이드는 실제 스크롤을 시작한 뒤부터 화면 진입을 감시한다.
    function startFirstPhotoReveal() {
        if (window.scrollY <= 0) return;
        if (!motion.matches && firstPhoto) observer.observe(firstPhoto);
        window.removeEventListener('scroll', startFirstPhotoReveal);
    }

    // 화면에 진입한 요소를 표시하고 다시 감시하지 않는다.
    function reveal(target) {
        target.classList.remove('is-store-pending');
        observer.unobserve(target);
    }

    // 스크롤로 화면에 들어온 요소의 등장 효과를 시작한다.
    function handleIntersection(entries) {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const target = entry.target;
            if (!stackedLayout.matches && target.classList.contains('store-story-copy')) return;
            reveal(target);
            if (!stackedLayout.matches && target.classList.contains('store-story-photo')) {
                const copy = target.closest('.store-story')?.querySelector('.store-story-copy');
                if (copy) reveal(copy);
            }
        });
    }

    // PC는 사진과 글을 동시에 표시하고 세로 배치에서는 각 요소를 따로 감시한다.
    function updateStoryTiming() {
        document.querySelectorAll('.store-story-copy').forEach((copy) => {
            copy.style.setProperty('--store-reveal-delay', stackedLayout.matches ? '150ms' : '0ms');
            if (!copy.classList.contains('is-store-pending')) return;
            const photo = copy.closest('.store-story')?.querySelector('.store-story-photo');
            if (!stackedLayout.matches && photo && !photo.classList.contains('is-store-pending')) {
                reveal(copy);
            } else {
                observer.unobserve(copy);
                observer.observe(copy);
            }
        });
    }

    // 모션 줄이기를 켜면 대기 중인 콘텐츠도 즉시 표시한다.
    function handleMotionChange(event) {
        if (!event.matches) return;
        targets.forEach(reveal);
        observer.disconnect();
    }

    // 키보드로 접근한 링크나 지도는 기다리지 않고 표시한다.
    function handleFocus(event) {
        const target = event.target.closest('.store-reveal');
        if (target) reveal(target);
    }

    /* 매장 요소 등장 순서 설정 */
    targets.forEach((target) => {
        let delay = 0;
        if (target.classList.contains('store-story-copy')) delay = stackedLayout.matches ? 150 : 0;
        if (target.classList.contains('store-guide-location')) delay = 150;
        if (target.classList.contains('store-guide-detail')) {
            const interval = window.matchMedia('(max-width: 768px)').matches ? 120 : 240;
            delay = [...target.parentElement.children].indexOf(target) * interval;
        }
        target.style.setProperty('--store-reveal-delay', `${delay}ms`);
        target.classList.add('store-reveal', 'is-store-pending');
        if (target === firstPhoto && window.scrollY <= 0) {
            window.addEventListener('scroll', startFirstPhotoReveal, { passive: true });
        } else {
            observer.observe(target);
        }
    });

    /* 매장 등장 접근성 이벤트 */
    motion.addEventListener('change', handleMotionChange);
    stackedLayout.addEventListener('change', updateStoryTiming);
    document.querySelector('main')?.addEventListener('focusin', handleFocus);
})();

/* 지도 섹션이 매장 소개를 덮는 스크롤 연출 */
// 소개의 마지막 화면을 잠시 고정하고 지도 섹션을 그 위로 올린다.
(() => {
    const introduction = document.querySelector('.store-introduction');
    const guide = document.querySelector('.store-guide');
    const main = introduction?.closest('main');
    if (!introduction || !guide || !main) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');

    // 화면과 소개 높이에 맞춰 전체 내용을 읽은 뒤 고정되도록 계산한다.
    function updateCoverLayout() {
        const offset = Math.min(0, window.innerHeight - introduction.offsetHeight);
        main.style.setProperty('--store-intro-sticky-top', `${offset}px`);
        main.classList.toggle('has-store-cover', !motion.matches);
    }

    /* 지도 덮기 레이아웃 크기와 모션 설정 감시 */
    if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(updateCoverLayout);
        observer.observe(introduction);
    }
    window.addEventListener('resize', updateCoverLayout);
    motion.addEventListener('change', updateCoverLayout);
    updateCoverLayout();
})();
