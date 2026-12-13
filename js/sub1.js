/* 샵 메뉴 분류 */
// 분류 버튼으로 같은 페이지의 상품 목록과 배경을 전환한다.
(() => {
    document.querySelectorAll('[data-shop-products]').forEach((section) => {

    const buttons = [...section.querySelectorAll('.shop-filters button')];
    const products = [...section.querySelectorAll('.shop-product')];
    const status = section.querySelector('.shop-products-status');
    const isGoods = section.classList.contains('goods-products');
    // 한글과 영문 상품명에서 띄어쓰기와 구분 기호 차이를 무시한다.
    function normalizeName(value) {
        return value.normalize('NFKC').toLowerCase().replace(/[\s_–-]+/g, '');
    }
    const searchQuery = (new URLSearchParams(location.search).get('q') || '').trim().slice(0, 80);
    const query = normalizeName(searchQuery) || searchQuery;
    const actions = section.querySelector('.shop-search-actions');
    // 상품명만 검색하고 가격, 배지, 버튼은 제외한다.
    const matches = products.filter(product => {
        const names = product.querySelectorAll('.shop-product-info h3, .shop-product-info p, .goods-info h4, .goods-info [lang="en"]');
        return !query || [...names].some(name => normalizeName(name.textContent).includes(query));
    });
    const matched = new Set(matches);
    if (searchQuery) {
        const tab = document.getElementById(section.getAttribute('aria-labelledby'));
        tab.textContent += ' (' + matched.size + ')';
        section.dataset.matches = matched.size;
        actions.hidden = false;
        status.classList.add('is-searching');
    }
    const labels = { all: isGoods ? '전체 굿즈' : '전체 메뉴', cake: '케이크', drink: '음료' };
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let activeCategory = null;
    const revealRows = new Map();

    /* 샵 상품 스크롤 순차 등장 */
    const observer = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting || entry.target.hidden) return;
            const row = isGoods ? revealRows.get(entry.target) ?? [entry.target] : [entry.target];
            row.forEach((product) => {
                product.classList.remove('is-awaiting-reveal');
                product.classList.add('is-revealed');
                observer.unobserve(product);
            });
        });
    }, { threshold: isGoods ? .12 : .08 }) : null;

    // 각 상품 목록에서 왼쪽부터 순서대로 등장하도록 지연 시간을 따로 계산한다.
    function prepareProductReveal() {
        observer?.disconnect();
        revealRows.clear();
        const isTablet = window.matchMedia('(max-width: 768px)').matches;
        const isMobile = window.matchMedia('(max-width: 480px)').matches;
        const columns = isGoods ? (isMobile ? 2 : 3) : (isMobile ? 2 : (isTablet ? 3 : 4));
        const indexes = new Map();
        const gridRows = new Map();
        products.forEach((product) => {
            product.classList.remove('is-awaiting-reveal', 'is-revealed');
            product.style.removeProperty('--shop-reveal-delay');
            if (product.hidden || reducedMotion.matches || !observer) return;
            const grid = product.parentElement;
            const index = indexes.get(grid) ?? 0;
            const delay = isGoods ? 120 + (index % columns) * 140 : (index % columns) * 70;
            product.style.setProperty('--shop-reveal-delay', `${delay}ms`);
            indexes.set(grid, index + 1);
            if (isGoods) {
                if (!gridRows.has(grid)) gridRows.set(grid, []);
                const rows = gridRows.get(grid);
                const rowIndex = Math.floor(index / columns);
                if (!rows[rowIndex]) rows[rowIndex] = [];
                rows[rowIndex].push(product);
                revealRows.set(product, rows[rowIndex]);
            }
            product.classList.add('is-awaiting-reveal');
            observer.observe(product);
        });
    }

    // 선택한 분류의 카드만 표시하고 선택 상태와 안내 문구를 갱신한다.
    function selectCategory(category) {
        if (!Object.hasOwn(labels, category) || activeCategory === category) return;
        activeCategory = category;
        section.dataset.filter = category;
        buttons.forEach((button) => {
            button.setAttribute('aria-pressed', String(button.dataset.filter === category));
        });
        let count = 0;
        products.forEach((product) => {
            const matchesCategory = category === 'all' || product.dataset.category === category;
            const visible = matchesCategory && matched.has(product);
            product.hidden = !visible;
            if (visible) count += 1;
        });
        section.querySelectorAll('.goods-collection').forEach(group => {
            group.hidden = !group.querySelector('.shop-product:not([hidden])');
        });
        const hint = actions.querySelector('p');
        hint.hidden = count > 0;
        if (!count) {
            hint.textContent = matched.size ? '다른 분류를 선택하거나 ALL을 눌러 보세요.' : '철자를 확인하거나 다른 검색어로 찾아보세요.';
        }
        status.textContent = searchQuery ? `“${searchQuery}” 검색 결과 ${count}개` : `${labels[category]} ${count}개`;
        prepareProductReveal();
    }

    /* 샵 메뉴 분류 이벤트 */
    buttons.forEach((button) => {
        button.addEventListener('click', () => selectCategory(button.dataset.filter));
    });
    reducedMotion.addEventListener('change', prepareProductReveal);
    window.matchMedia('(max-width: 768px)').addEventListener('change', prepareProductReveal);
    window.matchMedia('(max-width: 480px)').addEventListener('change', prepareProductReveal);
    section.addEventListener('shop:panel-show', prepareProductReveal);
    selectCategory('all');
    });
})();

/* 샵 상품 상세 팝업 */
// 모든 메뉴 상품 이미지에 딸기 생크림 케이크 팝업을 연결한다.
(() => {
    const dialog = document.querySelector('#shop-product-dialog');
    const list = document.querySelector('#shop-product-list');
    if (!dialog || !list) return;

    let opener = null;
    const nutritionToggle = dialog.querySelector('.shop-detail-nutrition-toggle');

    // 클릭한 상품과 관계없이 시안의 딸기 생크림 케이크 팝업을 연다.
    function openProduct(trigger) {
        opener = trigger;
        dialog.classList.remove('is-nutrition-open');
        nutritionToggle.setAttribute('aria-expanded', 'false');
        dialog.querySelector('.shop-detail-pickup').dataset.product = 'SB_Cream';
        dialog.showModal();
        document.documentElement.classList.add('has-shop-dialog');
    }

    // 메뉴 상품 이미지를 클릭하면 공통 팝업을 연다.
    function handleProductClick(event) {
        const trigger = event.target.closest('.shop-product-image');
        if (!trigger || !list.contains(trigger)) return;
        openProduct(trigger);
    }

    // 팝업 바깥 배경을 클릭했을 때만 팝업을 닫는다.
    function handleBackdropClick(event) {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    }

    // 팝업이 닫히면 스크롤 잠금을 풀고 열었던 버튼으로 포커스를 돌린다.
    function restorePage() {
        document.documentElement.classList.remove('has-shop-dialog');
        opener?.focus({ preventScroll: true });
    }

    // 태블릿 팝업의 영양정보 버튼으로 상세 수치를 펼치거나 접는다.
    function toggleNutrition() {
        const open = dialog.classList.toggle('is-nutrition-open');
        nutritionToggle.setAttribute('aria-expanded', String(open));
    }

    /* 샵 상품 팝업 이벤트 */
    list.addEventListener('click', handleProductClick);
    nutritionToggle.addEventListener('click', toggleNutrition);
    dialog.querySelector('.shop-detail-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', handleBackdropClick);
    dialog.addEventListener('close', restorePage);
})();

/* 샵 메뉴와 굿즈 탭 전환 */
// 상단 탭으로 배너와 상품 목록을 함께 전환하고 메뉴 분류 상태를 유지한다.
(() => {
    const tabs = [...document.querySelectorAll('[data-shop-tab]')];
    const banner = document.querySelector('.shop-banner');
    if (!tabs.length || !banner) return;
    const image = banner.querySelector('.shop-banner-image');
    const title = banner.querySelector('.shop-banner-title');
    const banners = {
        menu: { src: image.getAttribute('src'), alt: image.alt, width: 3840, height: 1040, title: 'MENU' },
        goods: { src: 'img/shop/sub_banner_02.jpg', alt: '분홍색 바구니에 담긴 다양한 색상의 SCOOPIE 캐릭터 인형과 파우치', width: 1920, height: 520, title: 'GOODS' }
    };
    let active = 'menu';

    // 선택한 탭의 배너와 패널을 표시하고 선택 상태를 주소에 저장한다.
    function selectTab(tab, updateAddress = true) {
        const category = tab.dataset.shopTab;
        if (category === active) return;
        active = category;
        if (updateAddress) window.history.replaceState(null, '', `#${category}`);
        tabs.forEach((button) => {
            const selected = button === tab;
            button.setAttribute('aria-selected', String(selected));
            button.tabIndex = selected ? 0 : -1;
            document.getElementById(button.getAttribute('aria-controls')).hidden = !selected;
        });
        const data = banners[category];
        image.src = data.src;
        image.alt = data.alt;
        image.width = data.width;
        image.height = data.height;
        title.textContent = data.title;
        banner.classList.remove('is-switching');
        void banner.offsetWidth;
        banner.classList.add('is-switching');
        document.getElementById(tab.getAttribute('aria-controls')).dispatchEvent(new Event('shop:panel-show'));
    }

    // 방향키와 Home·End 키로 탭을 선택하고 포커스를 이동한다.
    function handleTabKey(event) {
        const index = tabs.indexOf(event.currentTarget);
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        selectTab(tabs[next]);
        tabs[next].focus();
    }

    // 새로고침하거나 주소의 탭 값이 바뀌면 해당 탭을 복원한다.
    function restoreTab() {
        const onlyGoods = document.querySelector('#shop-menu-panel').dataset.matches === '0'
            && Number(document.querySelector('#shop-goods-panel').dataset.matches) > 0;
        const category = location.hash === '#goods' || (!location.hash && onlyGoods) ? 'goods' : 'menu';
        selectTab(tabs.find((tab) => tab.dataset.shopTab === category), false);
    }

    /* 샵 탭 이벤트 */
    tabs.forEach((tab) => {
        tab.addEventListener('click', () => selectTab(tab));
        tab.addEventListener('keydown', handleTabKey);
    });
    window.addEventListener('hashchange', restoreTab);
    restoreTab();
})();

/* 태블릿·모바일 굿즈 제목 상자 너비 */
// 실제 글자 폭을 측정해 작은 화면의 제목 상자를 문장보다 40% 넓게 맞춘다.
(() => {
    const panel = document.querySelector('#shop-goods-panel');
    if (!panel) return;
    const titles = [...panel.querySelectorAll('.goods-heading h3')];
    const compact = window.matchMedia('(max-width: 768px)');
    const mobile = window.matchMedia('(max-width: 480px)');

    // 폰트가 적용된 문장 폭을 기준으로 각 상자의 너비를 갱신한다.
    function updateTitleWidths() {
        if (!compact.matches || panel.hidden) return;
        titles.forEach((title) => {
            const range = document.createRange();
            range.selectNodeContents(title);
            const width = range.getBoundingClientRect().width;
            if (width > 0) title.style.setProperty('--goods-title-width', `${Math.ceil(width * 1.4)}px`);
        });
    }

    /* 굿즈 제목 크기 갱신 이벤트 */
    panel.addEventListener('shop:panel-show', updateTitleWidths);
    compact.addEventListener('change', updateTitleWidths);
    mobile.addEventListener('change', updateTitleWidths);
    document.fonts.ready.then(updateTitleWidths);
    updateTitleWidths();
})();
