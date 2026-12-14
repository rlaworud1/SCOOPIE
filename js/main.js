/* 브랜드 소개 고정 구도 화면 맞춤 */
// 모든 화면에서 케이크를 중앙에 고정한 채 신메뉴가 덮도록 구도를 맞춘다.
(() => {
    const section = document.querySelector('.brand-story');
    if (!section) return;

    // 구도의 축소 비율을 계산하고 화면별 케이크 고정 위치를 맞춘다.
    function fitBrandComposition() {
        const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
        const tablet = matchMedia('(width > 480px) and (max-width: 768px)').matches;
        const mobile = matchMedia('(max-width: 480px)').matches;
        const composition = section.querySelector('.brand-story-composition');
        const baseHeight = composition.offsetHeight;
        const innerWidth = section.querySelector('.brand-story-inner').clientWidth;
        const widthScale = matchMedia('(max-width: 768px)').matches ? Math.min(1, innerWidth / ((mobile ? 20 : tablet ? 41.25 : 75) * rootSize)) : 1;
        const height = mobile ? baseHeight * widthScale : Math.min(baseHeight * widthScale, Math.max(1, innerHeight - 8 * rootSize));
        section.style.setProperty('--brand-tablet-scale', tablet ? widthScale : 1);
        section.style.setProperty('--brand-mobile-scale', mobile ? widthScale : 1);
        // 케이크 위치를 측정하기 전에 이번 화면의 축소 비율을 반영한다.
        section.style.setProperty('--brand-scene-scale', height / baseHeight);
        const cake = section.querySelector('.brand-story-cake');
        // 작은 화면도 마지막 고정 화면에서 로고가 위로 벗어나고 케이크만 남도록 간격을 확보한다.
        section.style.removeProperty('--brand-small-cake-top');
        if (mobile || tablet) {
            const logo = section.querySelector('.brand-story-wordmark');
            const scale = height / baseHeight;
            const cakeTop = logo.offsetTop + logo.offsetHeight + (innerHeight / 2 + rootSize) / scale - cake.offsetHeight / 2;
            section.style.setProperty('--brand-small-cake-top', `${Math.max(cake.offsetTop, cakeTop)}px`);
        }
        // PC와 동일하게 케이크 중심을 화면 중앙에 고정한다.
        const sceneTop = innerHeight / 2 - (cake.offsetTop + cake.offsetHeight / 2) * height / baseHeight;
        if (mobile || tablet) {
            // 중앙에 고정된 뒤에도 신메뉴가 화면 아래에서 올라올 스크롤 거리를 확보한다.
            const stageTop = section.querySelector('.brand-story-cake-stage').offsetTop;
            const stageHeight = stageTop - sceneTop + innerHeight;
            section.style.setProperty(mobile ? '--brand-mobile-height' : '--brand-tablet-height', `${Math.max((mobile ? 1740 : 1765) * widthScale, stageHeight)}px`);
        } else {
            section.style.removeProperty('--brand-mobile-height');
            section.style.removeProperty('--brand-tablet-height');
        }
        section.style.setProperty('--brand-scene-height', `${height}px`);
        section.style.setProperty('--brand-scene-top', `${sceneTop}px`);
    }
    addEventListener('resize', fitBrandComposition);
    document.fonts.ready.then(fitBrandComposition);
    fitBrandComposition();
})();

/* 태블릿 브랜드 시안에 맞춘 딸기 위치 */
// 시안대로 배치된 상자를 따라 딸기 장식과 3D 경로의 좌표를 갱신한다.
(() => {
    const messages = [...document.querySelectorAll('.brand-story-message')];
    if (!messages.length) return;

    // 각 상자의 실제 위치를 측정해 딸기 장식을 상자 위에 배치한다.
    function fitBrandMessageBoxes() {
        if (!matchMedia('(width > 480px) and (max-width: 768px)').matches) return;
        const berrySelectors = ['.brand-story-strawberry-first', '.brand-story-strawberry-second', '.brand-story-strawberry-third'];
        messages.forEach((message, index) => {
            const berry = document.querySelector(berrySelectors[index]);
            if (berry) {
                const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
                berry.style.setProperty('--tablet-berry-x', `${message.offsetLeft + (message.offsetWidth - berry.offsetWidth) / 2}px`);
                berry.style.setProperty('--tablet-berry-y', `${message.offsetTop - berry.offsetHeight - 2 * rootSize}px`);
            }
        });
        document.querySelector('.brand-story')?.dispatchEvent(new Event('brand:layout-change'));
    }
    addEventListener('resize', fitBrandMessageBoxes);
    document.fonts.ready.then(fitBrandMessageBoxes);
    fitBrandMessageBoxes();
})();

/* 브랜드 소개 문구와 케이크 스크롤 등장 */
// 상자 문구와 영어 레터링 및 케이크만 화면 진입 시 서서히 표시한다.
(() => {
    const section = document.querySelector('.brand-story');
    if (!section || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const targets = [...section.querySelectorAll('.brand-story-message, .brand-story-title, .brand-story-wordmark, .brand-story-cake')];
    targets.forEach((target) => target.classList.add('brand-scroll-reveal'));

    // 화면에 들어온 요소만 한 번 나타내며 딸기와 고정 구도의 좌표는 변경하지 않는다.
    function revealBrandItems(entries, observer) {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
        });
    }
    const observer = new IntersectionObserver(revealBrandItems, { threshold: .12, rootMargin: '0px 0px -10% 0px' });
    targets.forEach((target) => observer.observe(target));
})();

/* 신메뉴 물결 배경 */
// 배경과 위아래 물결을 하나의 SVG 경로로 그려 축소 시 연결선이 생기지 않게 한다.
(() => {
    const section = document.querySelector('.new-menu');
    if (!section) return;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.classList.add('new-menu-shape');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    svg.append(path);
    section.prepend(svg);

    // 현재 섹션 크기에 맞춰 위아래 곡선과 가운데 면을 연결한다.
    function drawBackground() {
        const mobile = matchMedia('(max-width: 480px)').matches;
        const shapeScale = matchMedia('(width > 480px) and (max-width: 768px)').matches ? .6 : 1;
        const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 * shapeScale;
        const width = section.clientWidth;
        const height = section.clientHeight;
        // 모바일 신메뉴 시안의 둥글고 깊은 물결을 위아래 방향에 맞춰 연결한다.
        const step = (mobile ? 36 : 110) * unit;
        const radius = (mobile ? 18.5 : 59) * unit;
        const radiusY = mobile ? 16.5 * unit : radius;
        const edge = (mobile ? 14 : 40) * unit;
        const points = [(mobile ? -25 : -30) * unit];
        while (points[points.length - 1] < width + step) points.push(points[points.length - 1] + step);
        let shape = `M${points[0]} ${edge}`;
        for (let i = 1; i < points.length; i++) shape += `A${radius} ${radiusY} 0 0 1 ${points[i]} ${edge}`;
        shape += `L${points[points.length - 1]} ${height - edge}`;
        for (let i = points.length - 2; i >= 0; i--) shape += `A${radius} ${radiusY} 0 0 1 ${points[i]} ${height - edge}`;
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        path.setAttribute('d', `${shape}Z`);
    }
    drawBackground();
    new ResizeObserver(drawBackground).observe(section);
})();

/* 신메뉴 접시 스크롤 전환 */
// 신메뉴가 두 개 이상일 때 현재 구도를 고정하고 접시 회전과 메뉴 교체를 스크롤에 연결한다.
(() => {
    const stage = document.querySelector('.new-menu-scroll');
    const section = stage?.querySelector('.new-menu');
    if (!section) return;
    const products = [...section.querySelectorAll('.new-menu-product')];
    const cakes = [...section.querySelectorAll('.new-menu-cake')];
    if (products.length < 2 || cakes.length !== products.length) return;
    const dish = section.querySelector('.new-menu-dish');
    const menuButtons = [...section.querySelectorAll('[data-new-menu-go]')];
    // 태블릿 상세 사진을 접시와 같은 영역에 두고 텍스트 흐름과 분리한다.
    const tabletDetails = products.map((product, index) => {
        const layer = document.createElement('div');
        layer.className = 'new-menu-tablet-details';
        layer.setAttribute('aria-hidden', 'true');
        layer.style.opacity = index === 0 ? '1' : '0';
        product.querySelectorAll('.new-menu-thumbnails img').forEach((source) => {
            const image = source.cloneNode(true);
            image.alt = '';
            image.loading = 'eager';
            layer.append(image);
        });
        section.querySelector('.new-menu-visual').append(layer);
        return layer;
    });
    const brand = document.querySelector('.brand-story');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const smallScreen = matchMedia('(max-width: 768px)');
    let distance = 1;
    let holdDistance = 1;
    let transitionDistance = 1;
    let pinTop = 0;
    let frame = 0;
    let currentIndex = -1;
    stage.classList.add('has-menu-transitions');
    cakes.forEach((cake) => { cake.loading = 'eager'; });
    section.querySelectorAll('.new-menu-thumbnails img').forEach((image) => { image.loading = 'eager'; });

    // 현재 메뉴만 클릭과 키보드 탐색 및 읽기 대상으로 유지한다.
    function selectMenu(index) {
        if (index === currentIndex) return;
        currentIndex = index;
        menuButtons.forEach((button, i) => button.setAttribute('aria-current', String(i === index)));
        products.forEach((product, i) => {
            product.classList.toggle('is-current', i === index);
            product.inert = i !== index;
            product.setAttribute('aria-hidden', String(i !== index));
        });
        cakes.forEach((cake, i) => cake.setAttribute('aria-hidden', String(i !== index)));
    }

    // 스크롤 위치에 맞춰 접시 회전각과 이미지 및 설명의 투명도를 그린다.
    function renderMenu() {
        frame = 0;
        const stageTop = stage.getBoundingClientRect().top;
        // 신메뉴가 고정된 뒤에는 뒤쪽 케이크가 물결 틈으로 다시 보이지 않게 한다.
        brand?.classList.toggle('is-covered-by-new-menu', stageTop <= 0);
        // 작은 화면에서 동작을 줄일 때는 번호로 선택한 메뉴를 유지한다.
        const menuDistance = holdDistance + transitionDistance;
        const traveled = reducedMotion.matches && smallScreen.matches
            ? Math.max(0, currentIndex) * menuDistance
            : Math.max(0, Math.min(distance, pinTop - stageTop));
        const from = Math.min(Math.floor(traveled / menuDistance), products.length - 1);
        const to = Math.min(from + 1, products.length - 1);
        const transition = from === to ? 0 : Math.max(0, Math.min(1, (traveled - from * menuDistance - holdDistance) / transitionDistance));
        const fraction = transition * transition * (3 - 2 * transition);
        const position = from + fraction;
        const index = Math.round(position);
        selectMenu(index);
        dish.style.transform = `rotate(${reducedMotion.matches ? 0 : position * 360}deg)`;
        products.forEach((product, i) => {
            product.style.opacity = i === index ? (reducedMotion.matches ? 1 : Math.abs(fraction * 2 - 1)) : 0;
        });
        cakes.forEach((cake, i) => {
            const opacity = reducedMotion.matches ? Number(i === index) : (i === from ? 1 - fraction : i === to ? fraction : 0);
            cake.style.opacity = opacity;
            tabletDetails[i].style.opacity = opacity;
        });
    }

    // 여러 스크롤 이벤트를 프레임당 한 번의 화면 갱신으로 묶는다.
    function requestMenuRender() {
        if (!frame) frame = requestAnimationFrame(renderMenu);
    }

    // 태블릿은 실제 콘텐츠 높이로 배치하고 읽을 수 있는 위치에서 전환 구간을 고정한다.
    function resizeMenu() {
        pinTop = 0;
        const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
        const isTablet = matchMedia('(width > 480px) and (max-width: 768px)').matches;
        const isMobile = matchMedia('(max-width: 480px)').matches;
        const visibleHeight = Math.min(section.clientHeight, innerHeight);
        const contentScale = isTablet || isMobile
                ? 1
                : Math.min(1, Math.max(0, visibleHeight - 7 * rootSize) / (65.75 * rootSize));
        stage.style.setProperty('--new-menu-content-scale', contentScale);
        // 화면 높이에 따른 축소를 보정해 왼쪽 정보 배치의 기준선을 일정하게 유지한다.
        const infoLeft = (contentScale - 1) * 37.5 * rootSize / Math.max(contentScale, .001);
        stage.style.setProperty('--new-menu-info-left', `${infoLeft}px`);
        // 추가 여백을 빼고 문구와 사진이 기본 상태에서 차지하는 높이를 측정한다.
        stage.style.removeProperty('--new-menu-mobile-gap');
        if (isTablet || isMobile) {
            const inner = section.querySelector('.new-menu-inner');
            const visual = section.querySelector('.new-menu-visual');
            // 태블릿은 글씨 크기를 유지하고 접시와 양옆 사진만 남은 높이에 맞춘다.
            if (isTablet) stage.style.setProperty('--new-menu-visual-limit', 28.5 * rootSize + 'px');
            const bottomPadding = parseFloat(getComputedStyle(inner).paddingBottom);
            const available = innerHeight - (inner.offsetHeight - visual.offsetHeight) + (isTablet ? bottomPadding - 1.25 * rootSize : 0);
            stage.style.setProperty('--new-menu-wave', (isTablet ? 1.6875 : 1) * rootSize + 'px');
            stage.style.setProperty('--new-menu-visual-limit', Math.max(8 * rootSize, available) + 'px');
            const contentHeight = inner.offsetHeight;
            // 버튼 아래 여유를 맞추되 긴 화면에서도 전체 내용은 최대 32px까지만 내린다.
            const tabletOffset = isTablet ? Math.min(2 * rootSize, Math.max(0, innerHeight - 1.25 * rootSize - contentHeight + bottomPadding)) : 0;
            stage.style.setProperty('--new-menu-tablet-offset', tabletOffset + 'px');
            if (isMobile) {
                // 제목·사진·상품 정보 사이 두 곳과 버튼 위에 남는 높이를 나눈다.
                const spareHeight = Math.max(0, innerHeight - contentHeight - 2.5 * rootSize);
                const gap = Math.min(2 * rootSize, spareHeight / 3);
                if (gap > 0) stage.style.setProperty('--new-menu-mobile-gap', `${gap}px`);
            }
            // 화면 높이를 채우고 하단 물결은 추가 높이로 화면 아래에 둔다.
            const sectionHeight = Math.max(innerHeight, contentHeight + tabletOffset);
            stage.style.setProperty('--new-menu-height', sectionHeight + 'px');
            // 태블릿 상단 물결이 화면 밖으로 밀려나지 않도록 위쪽을 기준으로 고정한다.
            pinTop = isTablet ? 0 : innerHeight - sectionHeight;
        } else {
            stage.style.removeProperty('--new-menu-wave');
            stage.style.removeProperty('--new-menu-height');
            stage.style.removeProperty('--new-menu-visual-limit');
            stage.style.removeProperty('--new-menu-tablet-offset');
        }
        holdDistance = Math.max(innerHeight * .65, 480);
        transitionDistance = Math.max(innerHeight * .9, 640);
        distance = products.length * holdDistance + (products.length - 1) * transitionDistance;
        stage.style.height = `${section.offsetHeight + distance}px`;
        stage.style.setProperty('--new-menu-pin-top', `${pinTop}px`);
        requestMenuRender();
    }
    // 고정 구간이 있을 때는 선택한 메뉴까지 스크롤하고, 없을 때는 바로 바꾼다.
    function moveToMenu(event) {
        const index = Number(event.currentTarget.dataset.newMenuGo);
        if (reducedMotion.matches && smallScreen.matches) {
            selectMenu(index);
            requestMenuRender();
            return;
        }
        const start = stage.getBoundingClientRect().top + scrollY - pinTop;
        const offset = index * (holdDistance + transitionDistance) + holdDistance / 2;
        window.scrollTo({ top: start + offset, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }
    menuButtons.forEach((button) => button.addEventListener('click', moveToMenu));
    addEventListener('scroll', requestMenuRender, { passive: true });
    addEventListener('resize', resizeMenu);
    reducedMotion.addEventListener('change', requestMenuRender);
    new ResizeObserver(resizeMenu).observe(section);
    new ResizeObserver(resizeMenu).observe(section.querySelector('.new-menu-inner'));
    resizeMenu();
    renderMenu();
})();

/* 메뉴 카드 한 줄씩 스크롤 등장 */
// 화면별 그리드 열 수에 맞춰 같은 줄의 메뉴 카드를 함께 표시한다.
(() => {
    const section = document.querySelector('.menu-catalog');
    if (!section || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = [...section.querySelectorAll('.menu-catalog-grid > li')];
    const rows = new Map();
    section.classList.add('has-row-reveal');

    // 한 줄의 첫 카드가 진입하면 같은 줄의 카드 모두를 한 번에 나타낸다.
    function revealMenuRows(entries, observer) {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            rows.get(entry.target).forEach((card) => card.classList.add('is-revealed'));
            observer.unobserve(entry.target);
        });
    }
    const observer = new IntersectionObserver(revealMenuRows, { threshold: .18, rootMargin: '0px 0px -12% 0px' });
    // 화면 폭이 바뀌면 실제 열 수로 줄을 다시 구성한다.
    function prepareMenuRows() {
        observer.disconnect();
        rows.clear();
        const columns = getComputedStyle(section.querySelector('.menu-catalog-grid')).gridTemplateColumns.split(' ').length;
        for (let i = 0; i < cards.length; i += columns) {
            const row = cards.slice(i, i + columns);
            rows.set(cards[i], row);
            if (row.every((card) => card.classList.contains('is-revealed'))) continue;
            observer.observe(cards[i]);
        }
    }
    addEventListener('resize', prepareMenuRows);
    prepareMenuRows();
})();

/* 이벤트 카드 스크롤 등장 */
// 이벤트 카드가 화면 안에 들어올 때 각각 한 번씩 서서히 나타나게 한다.
(() => {
    const section = document.querySelector('.events');
    if (!section || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cards = [...section.querySelectorAll('.events-card')];
    section.classList.add('has-reveal');

    // 화면에 충분히 진입한 이벤트의 사진과 설명을 함께 표시한다.
    function revealEvents(entries, observer) {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
        });
    }
    const observer = new IntersectionObserver(revealEvents, { threshold: .15, rootMargin: '0px 0px -12% 0px' });
    cards.forEach((card) => observer.observe(card));
})();

/* 태블릿·모바일 매장 사진 슬라이드 */
// 태블릿·모바일에서 매장 사진 다섯 장을 파일 순서대로 반복 전환한다.
(() => {
    const slideshow = document.querySelector('.store-guide-slideshow');
    if (!slideshow) return;
    const slides = [...slideshow.querySelectorAll('img')];
    const dots = [...slideshow.querySelectorAll('[data-store-dot]')];
    const mobile = matchMedia('(max-width: 768px)');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let current = 0;
    let visible = false;
    let timer;

    // 선택한 사진과 하단 동그라미 표시를 함께 갱신한다.
    function showStorePhoto(index) {
        slides[current].classList.remove('is-active');
        slides[current].setAttribute('aria-hidden', 'true');
        current = index;
        slides[current].classList.add('is-active');
        slides[current].removeAttribute('aria-hidden');
        dots.forEach((dot, dotIndex) => dot.setAttribute('aria-current', String(dotIndex === current)));
    }

    // 마지막 사진 다음에는 첫 사진으로 자연스럽게 돌아간다.
    function showNextPhoto() {
        showStorePhoto((current + 1) % slides.length);
    }

    // 화면 밖이나 다른 탭에서는 자동 전환을 멈춘다.
    function updateStoreSlideshow() {
        clearInterval(timer);
        if (mobile.matches && visible && !document.hidden && !reducedMotion.matches && slides.length > 1) {
            timer = setInterval(showNextPhoto, 4000);
        }
    }

    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        updateStoreSlideshow();
    }).observe(slideshow);
    mobile.addEventListener('change', updateStoreSlideshow);
    reducedMotion.addEventListener('change', updateStoreSlideshow);
    document.addEventListener('visibilitychange', updateStoreSlideshow);
})();

/* SNS 사진 무한 흐름 */
// PC는 세로 두 열, 태블릿·모바일은 가로 두 줄로 사진을 끊김 없이 반복한다.
(() => {
    const gallery = document.querySelector('.sns-moments-gallery');
    if (!gallery) return;
    const tabletLayout = matchMedia('(max-width: 768px)');
    const mobileLayout = matchMedia('(max-width: 480px)');
    const columns = [...gallery.querySelectorAll('.sns-moments-column')];
    const originals = columns.map((column) => [...column.children]);

    // 작은 화면에서는 시안에 맞춰 세로 사진 윗줄과 정사각형 사진 아랫줄을 구성한다.
    function getPhotos(index) {
        if (!tabletLayout.matches || originals.length !== 2) return originals[index];
        if (mobileLayout.matches) return index === 0 ? [originals[0][0], originals[1][2], clonePhoto(originals[0][1])] : [originals[0][1], originals[1][0], originals[1][1]];
        return index === 0 ? [originals[0][0], originals[1][2]] : [originals[1][0], originals[1][1], originals[0][1]];
    }

    // 반복 장식은 키보드와 보조 기술의 탐색에서 제외한다.
    function clonePhoto(photo) {
        const clone = photo.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        clone.tabIndex = -1;
        clone.querySelector('img').loading = 'eager';
        return clone;
    }

    columns.forEach((column, index) => {
        let horizontal = tabletLayout.matches;
        let mobile = mobileLayout.matches;
        let photos = getPhotos(index);
        if (!photos.length) return;
        const group = document.createElement('div');
        group.className = 'sns-moments-photo-group';
        group.append(...photos);
        column.replaceChildren(group);
        while (getGroupLength() > 0 && getGroupLength() < getViewportLength()) {
            group.append(...photos.map(clonePhoto));
        }
        const repeat = group.cloneNode(true);
        repeat.setAttribute('aria-hidden', 'true');
        repeat.querySelectorAll('a').forEach((link) => { link.tabIndex = -1; });
        repeat.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
        column.append(repeat);
        column.style.setProperty('--sns-duration', `${getGroupLength() / 50}s`);
        column.classList.add('is-flowing');
        let motion = column.getAnimations()[0];
        let duration = getGroupLength() / 50 * 1000;
        const dragDirection = column.classList.contains('sns-moments-column-second') ? -1 : 1;
        let hovered = false;
        let dragging = false;
        let dragged = false;
        let previousPosition = 0;
        let startPosition = 0;

        // 현재 흐름 방향에 맞춰 사진 묶음의 반복 거리를 측정한다.
        function getGroupLength() {
            return horizontal ? group.offsetWidth : group.offsetHeight;
        }

        // 사진이 흐르는 방향에 해당하는 표시 영역의 길이를 구한다.
        function getViewportLength() {
            return horizontal ? gallery.clientWidth : gallery.clientHeight;
        }

        // 태블릿·모바일에서는 가로 좌표, PC에서는 세로 좌표로 드래그한다.
        function getPointerPosition(event) {
            return horizontal ? event.clientX : event.clientY;
        }

        // 화면 크기가 바뀌어도 사진 묶음이 빈틈 없이 이어지고 같은 속도로 흐르게 한다.
        function resizePhotoColumn() {
            if (horizontal !== tabletLayout.matches || mobile !== mobileLayout.matches) {
                horizontal = tabletLayout.matches;
                mobile = mobileLayout.matches;
                photos = getPhotos(index);
                group.replaceChildren(...photos);
                dragging = false;
                column.classList.remove('is-dragging');
            }
            while (getGroupLength() > 0 && getGroupLength() < getViewportLength()) group.append(...photos.map(clonePhoto));
            repeat.replaceChildren(...[...group.children].map(clonePhoto));
            duration = getGroupLength() / 50 * 1000;
            column.style.setProperty('--sns-duration', `${duration / 1000}s`);
            motion = column.getAnimations()[0];
            updatePlayback();
        }
        new ResizeObserver(resizePhotoColumn).observe(gallery);
        tabletLayout.addEventListener('change', resizePhotoColumn);
        mobileLayout.addEventListener('change', resizePhotoColumn);

        // 마우스 진입, 드래그, 키보드 탐색 중에는 해당 열만 멈춘다.
        function updatePlayback() {
            if (!motion) return;
            if (hovered || dragging || column.contains(document.activeElement)) motion.pause();
            else motion.play();
        }

        // 드래그를 끝내고 현재 위치에서 자동 흐름을 이어갈 준비를 한다.
        function endDrag(event) {
            if (!dragging) return;
            dragging = false;
            column.classList.remove('is-dragging');
            if (column.hasPointerCapture(event.pointerId)) column.releasePointerCapture(event.pointerId);
            hovered = column.matches(':hover');
            updatePlayback();
        }

        column.addEventListener('pointerenter', () => { hovered = true; updatePlayback(); });
        column.addEventListener('pointerleave', () => { hovered = false; updatePlayback(); });
        column.addEventListener('focusin', updatePlayback);
        column.addEventListener('focusout', () => queueMicrotask(updatePlayback));
        column.addEventListener('dragstart', (event) => event.preventDefault());
        column.addEventListener('pointerdown', (event) => {
            if (event.button !== 0 || !motion) return;
            event.preventDefault();
            dragging = true;
            dragged = false;
            startPosition = previousPosition = getPointerPosition(event);
            updatePlayback();
        });
        column.addEventListener('pointermove', (event) => {
            if (!dragging) return;
            const position = getPointerPosition(event);
            if (Math.abs(position - startPosition) > 4) {
                dragged = true;
                column.classList.add('is-dragging');
                column.setPointerCapture(event.pointerId);
            }
            const delta = position - previousPosition;
            previousPosition = position;
            motion.currentTime = (((motion.currentTime + delta * dragDirection / 50 * 1000) % duration) + duration) % duration;
        });
        column.addEventListener('pointerup', endDrag);
        column.addEventListener('pointercancel', endDrag);
        column.addEventListener('lostpointercapture', endDrag);
        column.addEventListener('click', (event) => {
            if (dragged) { event.preventDefault(); event.stopPropagation(); }
        }, true);
        updatePlayback();
    });
})();

/* 메인 배너 */
// 메인 배너의 무한 슬라이드와 자동 재생을 초기화한다.
(() => {
    const banner = document.querySelector('[data-banner]');
    if (!banner) return;

    const track = banner.querySelector('.main-banner-track');
    const slides = [...track.children];
    const count = slides.length;
    if (count < 2) return;

    const dots = [...banner.querySelectorAll('[data-banner-dot]')];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const interval = 5000;
    let position = 1;
    let moving = false;
    let paused = reducedMotion.matches;
    let hovered = false;
    let focused = false;
    let timer;
    let transitionTimer;

    /* 메인 배너 무한 반복 준비 */
    // 양 끝에 화면 전환용 복제 슬라이드를 넣고 보조 기술의 탐색에서 제외한다.
    function cloneSlide(slide) {
        const clone = slide.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        clone.inert = true;
        clone.dataset.clone = 'true';
        clone.querySelector('img').removeAttribute('fetchpriority');
        return clone;
    }

    track.prepend(cloneSlide(slides[count - 1]));
    track.append(cloneSlide(slides[0]));

    // 실제 슬라이드 번호와 현재 슬라이드의 접근성 상태를 갱신한다.
    function updateCurrentSlide() {
        const activeIndex = (position - 1 + count) % count;
        slides.forEach((slide, index) => {
            slide.setAttribute('aria-hidden', String(index !== activeIndex));
            slide.inert = index !== activeIndex;
        });
        dots.forEach((dot, index) => {
            dot.setAttribute('aria-current', String(index === activeIndex));
        });
    }

    // 트랙을 한 슬라이드 너비 단위로 이동하거나 애니메이션 없이 위치를 보정한다.
    function renderPosition(animate) {
        track.classList.toggle('is-resetting', !animate);
        track.style.transform = `translate3d(${-position * 100}%, 0, 0)`;
        updateCurrentSlide();
    }

    // 자동 재생 조건을 확인하고 다음 장으로 이동할 타이머를 예약한다.
    function scheduleAutoplay() {
        window.clearTimeout(timer);
        if (paused || hovered || focused || document.hidden || moving) return;
        timer = window.setTimeout(() => moveSlide(1), interval);
    }

    // 복제 슬라이드에 도착하면 같은 이미지의 원본 위치로 즉시 연결한다.
    function finishTransition() {
        if (!moving) return;
        window.clearTimeout(transitionTimer);
        if (position === 0) position = count;
        if (position === count + 1) position = 1;
        renderPosition(false);
        moving = false;
        scheduleAutoplay();
    }

    // 중복 이동을 방지하면서 지정한 거리만큼 슬라이드를 이동한다.
    function moveSlide(direction) {
        if (moving || direction === 0) return;
        window.clearTimeout(timer);
        moving = true;
        // 위치 보정이 먼저 반영되도록 한 뒤 다음 전환을 시작한다.
        void track.offsetWidth;
        position += direction;
        renderPosition(!reducedMotion.matches);
        if (reducedMotion.matches) {
            finishTransition();
        } else {
            transitionTimer = window.setTimeout(finishTransition, 800);
        }
    }

    /* 메인 배너 슬라이드 이벤트 */
    track.addEventListener('transitionend', (event) => {
        if (event.target === track && event.propertyName === 'transform') finishTransition();
    });
    // 좌우 버튼을 누르면 인접한 배너로 이동하고 끝에서는 처음과 마지막을 연결한다.
    banner.querySelector('[data-banner-prev]')?.addEventListener('click', () => moveSlide(-1));
    banner.querySelector('[data-banner-next]')?.addEventListener('click', () => moveSlide(1));
    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => {
            const activeIndex = (position - 1 + count) % count;
            if (activeIndex === count - 1 && index === 0) moveSlide(1);
            else if (activeIndex === 0 && index === count - 1) moveSlide(-1);
            else moveSlide(index - activeIndex);
        });
    });
    banner.addEventListener('keydown', (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        moveSlide(event.key === 'ArrowLeft' ? -1 : 1);
    });

    /* 메인 배너 자동 재생 이벤트 */
    banner.addEventListener('mouseenter', () => {
        hovered = true;
        scheduleAutoplay();
    });
    banner.addEventListener('mouseleave', () => {
        hovered = false;
        scheduleAutoplay();
    });
    banner.addEventListener('focusin', () => {
        focused = true;
        scheduleAutoplay();
    });
    banner.addEventListener('focusout', (event) => {
        if (banner.contains(event.relatedTarget)) return;
        focused = false;
        scheduleAutoplay();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) finishTransition();
        scheduleAutoplay();
    });
    reducedMotion.addEventListener('change', () => {
        paused = reducedMotion.matches;
        finishTransition();
        scheduleAutoplay();
    });

    /* 메인 배너 초기 표시 */
    renderPosition(false);
    scheduleAutoplay();
})();

/* 섹션1 딸기 3D 스크롤 */
// 브랜드 소개 영역의 스크롤 진행량에 맞춰 딸기 모델을 이동하고 회전시킨다.
(() => {
    const section = document.querySelector('.brand-story');
    const canvas = section?.querySelector('.brand-story-canvas');
    if (!section || !canvas) return;
    if (window.location.protocol === 'file:') {
        section.classList.add('has-static-berries');
        return;
    }

    const inner = section.querySelector('.brand-story-inner');
    const cake = section.querySelector('.brand-story-cake');
    const banner = document.querySelector('.main-banner');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    section.classList.toggle('has-static-berries', reducedMotion.matches);
    let THREE;
    let renderer;
    let scene;
    let camera;
    let strawberryGroup;
    let uprightRotation;
    let path;
    let pathPoint;
    let loading = false;
    let ready = false;
    let failed = false;
    let inView = false;
    let contextLost = false;
    let sizeDirty = true;
    let firstFrame = true;
    let frame = 0;
    let previousTime = 0;
    let currentProgress = 0;
    let viewportWidth = 0;
    let viewportHeight = 0;
    let rootSize = 16;
    let layoutScale = 1;
    let closingHold = 0;
    let centeredTabletPath = false;
    let mobilePath = false;

    // 화면 크기와 시안의 상대 좌표를 3D 카메라에 반영한다.
    function resizeScene() {
        viewportWidth = section.clientWidth;
        viewportHeight = Math.min(window.innerHeight, section.clientHeight);
        closingHold = parseFloat(getComputedStyle(section).getPropertyValue('--brand-story-hold')) || 0;
        rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
        mobilePath = matchMedia('(max-width: 480px)').matches;
        layoutScale = matchMedia('(max-width: 768px)').matches ? Math.min(1, inner.clientWidth / (75 * rootSize)) : 1;
        if (mobilePath) layoutScale = inner.clientWidth / (20 * rootSize) * .36;
        const pathUnit = rootSize * layoutScale;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.setSize(viewportWidth, viewportHeight, false);
        camera.left = -viewportWidth / 2;
        camera.right = viewportWidth / 2;
        camera.top = viewportHeight / 2;
        camera.bottom = -viewportHeight / 2;
        camera.updateProjectionMatrix();

        // 화면별 상자 배치에 맞춘 경로를 만든 뒤 케이크 뒤쪽으로 연결한다.
        centeredTabletPath = matchMedia('(width > 480px) and (max-width: 768px)').matches;
        if (mobilePath) {
            // 모바일 시안의 딸기 표식 중심을 따라 중앙·오른쪽·왼쪽·케이크 위로 이동한다.
            const unit = inner.clientWidth / 320;
            path = new THREE.CatmullRomCurve3([
                new THREE.Vector3(160 * unit, 70 * unit, 0),
                new THREE.Vector3(260 * unit, 480 * unit, 0),
                new THREE.Vector3(60 * unit, 843 * unit, 0),
                new THREE.Vector3(160 * unit, 1462 * unit, 0)
            ]);
        } else if (centeredTabletPath) {
            // 태블릿 딸기는 중앙에서 시작해 상자들을 지그재그로 지나 다시 중앙에 도착한다.
            const points = [...section.querySelectorAll('.brand-story-message')].map((message) => new THREE.Vector3(
                message.offsetLeft + message.offsetWidth / 2,
                message.offsetTop - 5 * rootSize,
                0
            ));
            points.unshift(new THREE.Vector3(inner.clientWidth / 2, 5 * rootSize, 0));
            points.push(new THREE.Vector3(inner.clientWidth / 2, section.querySelector('.brand-story-cake-stage').offsetTop - 6.25 * rootSize * layoutScale, 0));
            path = new THREE.CatmullRomCurve3(points);
        } else path = new THREE.CatmullRomCurve3([
            new THREE.Vector3(38.4375 * pathUnit, 11.25 * pathUnit, 0),
            new THREE.Vector3(43.4375 * pathUnit, 35.9375 * pathUnit, 0),
            new THREE.Vector3(33.4375 * pathUnit, 58.4375 * pathUnit, 0),
            new THREE.Vector3(39.6875 * pathUnit, 93.75 * pathUnit, 0),
            new THREE.Vector3(38.4375 * pathUnit, 118.75 * pathUnit, 0)
        ]);
        sizeDirty = false;
    }

    // 스크롤을 부드럽게 보간하고 현재 화면 좌표에 딸기를 그린다.
    function renderFrame(time) {
        frame = 0;
        if (!ready || !inView || document.hidden || reducedMotion.matches || contextLost) return;
        if (sizeDirty) resizeScene();

        const sectionRect = section.getBoundingClientRect();
        const innerRect = inner.getBoundingClientRect();
        const canvasRect = canvas.getBoundingClientRect();
        // 메인 배너의 위쪽 1/3이 사라질 때 시작하고 케이크 뒤에 도착하면 완료한다.
        const bannerRect = banner?.getBoundingClientRect();
        const entryOffset = bannerRect ? sectionRect.top - bannerRect.top - bannerRect.height / 3 : 0;
        const distance = Math.max(section.clientHeight - closingHold - viewportHeight + entryOffset, 1);
        const targetProgress = THREE.MathUtils.clamp((entryOffset - sectionRect.top) / distance, 0, 1);
        const delta = THREE.MathUtils.clamp((time - previousTime) / 1000, 0, .05);
        previousTime = time;
        currentProgress = firstFrame ? targetProgress : THREE.MathUtils.clamp(THREE.MathUtils.damp(currentProgress, targetProgress, 12, delta), 0, 1);
        firstFrame = false;
        if (Math.abs(targetProgress - currentProgress) < .0001) currentProgress = targetProgress;

        // 마지막 이동은 고정된 케이크의 실제 위치를 따라가며 몸통 뒤로 들어간다.
        const pathProgress = mobilePath ? Math.min(currentProgress / .9, 1) : centeredTabletPath ? Math.min(currentProgress / .65, 1) : Math.min(currentProgress, .65);
        path.getPoint(pathProgress, pathPoint);
        const cakeRect = cake.getBoundingClientRect();
        const hidingProgress = THREE.MathUtils.smoothstep(currentProgress, mobilePath ? .85 : .65, mobilePath ? .98 : .95);
        const hidingX = centeredTabletPath || mobilePath ? innerRect.left + innerRect.width / 2 : cakeRect.left + cakeRect.width / 2;
        const strawberryX = THREE.MathUtils.lerp(innerRect.left + pathPoint.x, hidingX, hidingProgress);
        const strawberryY = THREE.MathUtils.lerp(innerRect.top + pathPoint.y, cakeRect.top + cakeRect.height * .55, hidingProgress);
        // PC 딸기만 20% 줄이고 케이크에 닿는 판정에도 같은 크기를 반영한다.
        const strawberrySize = 12.5 * rootSize * layoutScale * (matchMedia('(min-width: 769px)').matches ? .8 : 1);
        // 투명 여백을 제외한 케이크 윗부분에 닿기 전까지 문구와 로고보다 앞에 둔다.
        const behindCake = hidingProgress > 0 && strawberryY + strawberrySize / 2 >= cakeRect.top + cakeRect.height * .17;
        section.classList.toggle('is-strawberry-behind-cake', behindCake);
        strawberryGroup.position.set(
            strawberryX - canvasRect.left - viewportWidth / 2,
            viewportHeight / 2 - (strawberryY - canvasRect.top),
            0
        );
        updateStrawberryRotation(currentProgress);
        const depthScale = 1 - THREE.MathUtils.smoothstep(currentProgress, .75, 1) * .12;
        strawberryGroup.scale.setScalar(strawberrySize * depthScale);
        // 케이크 뒤에 완전히 들어간 딸기가 이후 스크롤에서 다시 드러나지 않게 한다.
        strawberryGroup.visible = currentProgress < (mobilePath ? .98 : .95);
        renderer.render(scene, camera);
        section.classList.remove('has-static-berries');
        section.classList.add('has-3d');

        if (currentProgress !== targetProgress) frame = window.requestAnimationFrame(renderFrame);
    }

    // 케이크에 닿기 전에 회전을 부드럽게 정리해 꼭지가 위를 향한 자세로 내려보낸다.
    function updateStrawberryRotation(progress) {
        const tumblingProgress = Math.min(progress, .65);
        strawberryGroup.rotation.set(
            -.12 + tumblingProgress * Math.PI * 1.4,
            -.35 + tumblingProgress * Math.PI * 3,
            -.22 + Math.sin(tumblingProgress * Math.PI * 2) * .35 + tumblingProgress * .6
        );
        strawberryGroup.quaternion.slerp(uprightRotation, THREE.MathUtils.smoothstep(progress, .65, .82));
    }

    // 스크롤이나 크기 변경이 있을 때 필요한 프레임만 예약한다.
    function requestRender() {
        if (frame || !ready || !inView || document.hidden || reducedMotion.matches || contextLost) return;
        previousTime = performance.now();
        frame = window.requestAnimationFrame(renderFrame);
    }

    // 화면 밖이나 비활성 상태에서는 3D 렌더링을 중지한다.
    function stopRendering() {
        window.cancelAnimationFrame(frame);
        frame = 0;
    }

    // 과육 재질에만 붉은 색감을 더하고 흰 반사광을 줄여 꼭지와 씨앗 색을 유지한다.
    function tintStrawberryFruit(strawberry) {
        const fruitTone = new THREE.Color(getComputedStyle(section).getPropertyValue('--color-strawberry').trim());
        const adjustedMaterials = new Set();
        strawberry.traverse((object) => {
            if (!object.isMesh) return;
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => {
                if (!material || material.name !== 'Material' || adjustedMaterials.has(material)) return;
                material.color.lerp(fruitTone, .65);
                material.sheen = .12;
                material.clearcoatRoughness = .18;
                material.needsUpdate = true;
                adjustedMaterials.add(material);
            });
        });
    }

    // 전달받은 모델을 불러와 중심과 크기를 맞추고 투명한 3D 장면을 준비한다.
    async function initializeScene() {
        if (loading || ready || failed || reducedMotion.matches) return;
        loading = true;
        try {
            const modules = await Promise.all([import('three'), import('three/addons/loaders/GLTFLoader.js')]);
            THREE = modules[0];
            const { GLTFLoader } = modules[1];
            renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
            renderer.outputColorSpace = THREE.SRGBColorSpace;
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = 1.2;
            renderer.setClearColor(0x000000, 0);

            scene = new THREE.Scene();
            camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 4000);
            camera.position.set(0, 0, 1000);
            camera.lookAt(0, 0, 0);
            scene.add(new THREE.AmbientLight(0xffffff, 1.5));
            const keyLight = new THREE.DirectionalLight(0xffffff, 3);
            keyLight.position.set(5, 8, 6);
            scene.add(keyLight);
            const fillLight = new THREE.DirectionalLight(0xffffff, 1.5);
            fillLight.position.set(-4, 2, 4);
            scene.add(fillLight);

            const gltf = await new GLTFLoader().loadAsync(new URL('model/strawberry.glb', document.baseURI).href);
            const strawberry = gltf.scene;
            tintStrawberryFruit(strawberry);
            const bounds = new THREE.Box3().setFromObject(strawberry);
            const size = bounds.getSize(new THREE.Vector3());
            strawberry.scale.setScalar(1 / Math.max(size.x, size.y, size.z));
            strawberry.updateMatrixWorld(true);
            bounds.setFromObject(strawberry);
            strawberry.position.sub(bounds.getCenter(new THREE.Vector3()));

            strawberryGroup = new THREE.Group();
            uprightRotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -.35, 0));
            strawberryGroup.add(strawberry);
            scene.add(strawberryGroup);
            pathPoint = new THREE.Vector3();
            ready = true;
            requestRender();
        } catch (error) {
            failed = true;
            renderer?.dispose();
            section.classList.remove('has-3d');
            section.classList.add('has-static-berries');
            console.warn('딸기 3D를 불러오지 못해 기본 장식을 표시합니다.', error);
        } finally {
            loading = false;
        }
    }

    /* 딸기 3D 스크롤 및 화면 상태 이벤트 */
    const observer = new IntersectionObserver((entries) => {
        inView = entries[0].isIntersecting;
        if (inView) {
            initializeScene();
            requestRender();
        } else {
            stopRendering();
            firstFrame = true;
        }
    }, { rootMargin: '300px 0px' });
    observer.observe(section);
    section.addEventListener('brand:layout-change', () => {
        sizeDirty = true;
        requestRender();
    });
    window.addEventListener('scroll', requestRender, { passive: true });
    window.addEventListener('resize', () => {
        sizeDirty = true;
        requestRender();
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopRendering();
        else requestRender();
    });
    reducedMotion.addEventListener('change', () => {
        section.classList.toggle('has-static-berries', reducedMotion.matches || failed || contextLost);
        if (reducedMotion.matches) {
            stopRendering();
            section.classList.remove('has-3d');
        } else if (inView) {
            firstFrame = true;
            initializeScene();
            requestRender();
        }
    });
    canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
        contextLost = true;
        stopRendering();
        section.classList.remove('has-3d');
        section.classList.add('has-static-berries');
    });
    canvas.addEventListener('webglcontextrestored', () => {
        contextLost = false;
        firstFrame = true;
        requestRender();
    });
})();
