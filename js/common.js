/* 헤더 */
(() => {
    const header = document.querySelector('[data-header]');
    if (!header) return;

    const menu = header.querySelector('.header-menu');
    const menuButtons = [...header.querySelectorAll('[data-menu]')];
    const search = header.querySelector('.header-search');
    const searchToggle = header.querySelector('[data-search-toggle]');
    const searchInput = header.querySelector('#header-search-input');
    // 결과 화면에서 기존 검색어를 바로 고쳐 검색할 수 있게 한다.
    searchInput.value = (new URLSearchParams(location.search).get('q') || '').trim().slice(0, 80);
    searchInput.form.addEventListener('submit', event => {
        searchInput.value = searchInput.value.trim();
        if (!searchInput.value) {
            event.preventDefault();
            searchInput.reportValidity();
        }
    });
    const mobileMenuToggle = header.querySelector('[data-header-menu-toggle]');
    const mobileLayout = window.matchMedia('(max-width: 768px)');
    let menuBackdrop = null;
    if (mobileMenuToggle) {
        menuBackdrop = document.createElement('button');
        menuBackdrop.type = 'button';
        menuBackdrop.className = 'header-menu-backdrop';
        menuBackdrop.setAttribute('aria-label', '전체 메뉴 닫기');
        menuBackdrop.tabIndex = -1;
        menuBackdrop.hidden = true;
        header.after(menuBackdrop);
        menuBackdrop.addEventListener('click', () => {
            setMenu(false);
            mobileMenuToggle.focus({ preventScroll: true });
        });
    }
    let closeTimer;
    let activeMenuButton = null;

    /* 신메뉴 회전 종료 후 헤더 고정 */
    const catalog = document.querySelector('.menu-catalog');
    const menuStage = document.querySelector('.new-menu-scroll');
    const newMenu = menuStage?.querySelector('.new-menu');
    if (catalog) {
        const spacer = document.createElement('div');
        spacer.className = 'header-scroll-spacer';
        spacer.setAttribute('aria-hidden', 'true');
        header.after(spacer);
        header.classList.add('has-scroll-trigger');
        let pinned = false;
        let pinFrame = 0;

        // 접시 전환이 끝난 뒤 헤더 높이만큼 더 내려가면 전체 헤더를 고정한다.
        function updatePinnedHeader() {
            pinFrame = 0;
            if (document.body.classList.contains('is-mobile-menu-open')) {
                header.style.setProperty('--mobile-header-height', `${header.offsetHeight}px`);
                return;
            }
            const shouldPin = menuStage && newMenu
                ? menuStage.getBoundingClientRect().bottom <= newMenu.offsetHeight + (parseFloat(getComputedStyle(menuStage).getPropertyValue('--new-menu-pin-top')) || 0) - header.offsetHeight
                : catalog.getBoundingClientRect().top <= 0;
            if (shouldPin !== pinned) {
                pinned = shouldPin;
                header.classList.toggle('is-section-fixed', pinned);
                setMenu(false);
                setSearch(false);
            }
            spacer.style.height = pinned ? `${header.offsetHeight}px` : '0px';
        }

        // 스크롤 중 헤더 고정 상태를 프레임당 한 번만 확인한다.
        function requestHeaderUpdate() {
            if (!pinFrame) pinFrame = requestAnimationFrame(updatePinnedHeader);
        }
        window.addEventListener('scroll', requestHeaderUpdate, { passive: true });
        window.addEventListener('resize', requestHeaderUpdate);
        const headerObserver = new ResizeObserver(requestHeaderUpdate);
        headerObserver.observe(header);
        if (menuStage) headerObserver.observe(menuStage);
        updatePinnedHeader();
    }

    // 전체 메뉴의 표시 상태와 접근성 속성을 함께 갱신한다.
    function setMenu(open, activeMenu = '') {
        window.clearTimeout(closeTimer);
        const wasMobileOpen = document.body.classList.contains('is-mobile-menu-open');
        const mobileOpen = Boolean(mobileMenuToggle) && mobileLayout.matches && open;
        document.body.classList.toggle('is-mobile-menu-open', mobileOpen);
        document.documentElement.classList.toggle('has-mobile-menu-open', mobileOpen);
        if (menuBackdrop) menuBackdrop.hidden = !mobileOpen;
        const spacer = document.querySelector('.header-scroll-spacer');
        if (mobileOpen) {
            header.style.setProperty('--mobile-header-height', `${header.offsetHeight}px`);
            if (spacer) spacer.style.height = `${header.offsetHeight}px`;
        } else if (wasMobileOpen) {
            if (spacer) spacer.style.height = header.classList.contains('is-section-fixed') ? `${header.offsetHeight}px` : '0px';
            window.dispatchEvent(new Event('scroll'));
        }
        menu.classList.toggle('is-open', open);
        menu.setAttribute('aria-hidden', String(!open));
        menu.inert = !open;
        mobileMenuToggle?.setAttribute('aria-expanded', String(open));
        mobileMenuToggle?.setAttribute('aria-label', open ? '전체 메뉴 닫기' : '전체 메뉴 열기');
        activeMenuButton = open ? menuButtons.find((button) => button.dataset.menu === activeMenu) : null;
        menuButtons.forEach((button) => {
            button.setAttribute('aria-expanded', String(open));
        });
        if (open) setSearch(false);
        if (mobileOpen) requestAnimationFrame(() => menu.querySelector('a')?.focus({ preventScroll: true }));
    }

    // 검색창을 열거나 닫고 열렸을 때 입력창으로 포커스를 옮긴다.
    function setSearch(open) {
        search.hidden = !open;
        searchToggle.setAttribute('aria-expanded', String(open));
        searchToggle.setAttribute('aria-label', open ? '검색 닫기' : '검색 열기');
        if (open) {
            setMenu(false);
            searchInput.focus();
        }
    }

    // 마우스가 헤더를 벗어나면 짧은 유예 시간 후 전체 메뉴를 닫는다.
    function scheduleClose() {
        if (mobileMenuToggle && mobileLayout.matches) return;
        if (menu.contains(document.activeElement)) return;
        closeTimer = window.setTimeout(() => setMenu(false), 150);
    }

    /* 헤더 전체 메뉴 이벤트 */
    mobileMenuToggle?.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    mobileLayout.addEventListener('change', () => setMenu(false));
    // 펼쳐진 메뉴에서 페이지나 같은 페이지의 구간을 선택하면 메뉴를 접는다.
    menu.addEventListener('click', (event) => {
        if (mobileMenuToggle && mobileLayout.matches && event.target.closest('a')) setMenu(false);
    });
    menuButtons.forEach((button) => {
        button.addEventListener('pointerenter', (event) => {
            if (event.pointerType === 'mouse') setMenu(true, button.dataset.menu);
        });
        button.addEventListener('focus', () => {
            setMenu(true, button.dataset.menu);
        });
        button.addEventListener('click', () => setMenu(true, button.dataset.menu));
        button.addEventListener('keydown', (event) => {
            if (event.key !== 'ArrowDown') return;
            event.preventDefault();
            setMenu(true, button.dataset.menu);
            header.querySelector(`[data-group="${button.dataset.menu}"] a`).focus();
        });
    });

    header.addEventListener('pointerenter', () => window.clearTimeout(closeTimer));
    header.addEventListener('pointerleave', scheduleClose);
    header.addEventListener('focusout', (event) => {
        if (!header.contains(event.relatedTarget)) {
            setMenu(false);
            setSearch(false);
        }
    });

    /* 헤더 검색 및 닫기 이벤트 */
    searchToggle.addEventListener('click', () => setSearch(search.hidden));
    document.addEventListener('click', (event) => {
        if (!header.contains(event.target)) {
            setMenu(false);
            setSearch(false);
        }
    });
    header.addEventListener('keydown', (event) => {
        // 세로 메뉴가 열려 있을 때 키보드 포커스를 헤더와 메뉴 안에 유지한다.
        if (event.key === 'Tab' && document.body.classList.contains('is-mobile-menu-open')) {
            const controls = [...header.querySelectorAll('a[href], button, input')].filter((element) => element.getClientRects().length && !element.closest('[inert]'));
            const first = controls[0];
            const last = controls[controls.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
        if (event.key !== 'Escape') return;
        if (!search.hidden) {
            setSearch(false);
            searchToggle.focus();
        } else if (menu.classList.contains('is-open')) {
            const trigger = activeMenuButton || mobileMenuToggle;
            if (trigger) trigger.focus();
            setMenu(false);
        }
    });
})();

/* 공통 고정 맨 위로 이동 */
// 맨 위로 버튼을 누르면 모션 설정에 맞춰 페이지 상단으로 이동한다.
(() => {
    const button = document.querySelector('[data-scroll-top]');
    if (!button) return;

    // 푸터의 변형 및 잘림 효과를 피하고 기존 버튼 하나만 사용한다.
    button.classList.replace('footer-scroll-top', 'floating-scroll-top');
    button.replaceChildren();
    document.body.append(button);

    // 첫 화면을 어느 정도 지나면 버튼을 표시한다.
    function updateTopButton() {
        const hidden = window.scrollY < Math.min(400, window.innerHeight * .6);
        if (button.inert === hidden) return;
        button.inert = hidden;
    }

    updateTopButton();
    window.addEventListener('scroll', updateTopButton, { passive: true });
    window.addEventListener('resize', updateTopButton);
    window.addEventListener('pageshow', updateTopButton);

    // 상단으로 스크롤하고 홈 링크에 키보드 포커스를 돌려준다.
    function scrollToTop() {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' });
        document.querySelector('.header-logo a')?.focus({ preventScroll: true });
    }

    button.addEventListener('click', scrollToTop);
})();
