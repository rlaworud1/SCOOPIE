/* 모바일 스크롤 등장 순서 관리 */
// 한 화면에 여러 묶음이 들어와도 위에서 아래로 하나씩 등장시킨다.
const brandMobileReveal = (() => {
    const layout = window.matchMedia('(max-width: 480px)');
    const pending = [];
    let playing = false;

    // PC와 태블릿은 바로 표시하고 모바일은 화면 위치에 따라 대기시킨다.
    function show(trigger, targets, reveal, duration) {
        if (!layout.matches) {
            reveal();
            return;
        }
        pending.push({ trigger, targets, reveal, duration });
        if (!playing) {
            playing = true;
            requestAnimationFrame(playNext);
        }
    }

    // 화면 위쪽부터 재생하되 이전 효과가 끝나기 0.18초 전에 다음 등장을 시작한다.
    function playNext() {
        if (!pending.length) {
            playing = false;
            return;
        }
        pending.sort((a, b) => a.trigger.getBoundingClientRect().top - b.trigger.getBoundingClientRect().top);
        const item = pending.shift();
        item.reveal();
        const visible = item.trigger.getClientRects().length && item.trigger.getBoundingClientRect().bottom > 0;
        const duration = item.duration ?? getDuration(item.targets);
        window.setTimeout(playNext, visible ? Math.max(120, duration - 180) : 0);
    }

    // CSS에 지정된 지연과 전환·애니메이션 시간을 합쳐 다음 등장 시점을 계산한다.
    function getDuration(targets) {
        return Math.max(0, ...targets.filter((target) => target.getClientRects().length).map((target) => {
            const style = getComputedStyle(target);
            return Math.max(
                getEndTime(style.transitionDuration, style.transitionDelay),
                getEndTime(style.animationDuration, style.animationDelay)
            );
        }));
    }

    // 쉼표로 나뉜 CSS 시간 목록에서 가장 늦게 끝나는 시간을 구한다.
    function getEndTime(durations, delays) {
        const times = durations.split(',').map(toMilliseconds);
        const offsets = delays.split(',').map(toMilliseconds);
        return Math.max(...times.map((time, index) => time + offsets[index % offsets.length]));
    }

    // CSS의 초와 밀리초 값을 모두 밀리초로 변환한다.
    function toMilliseconds(value) {
        return parseFloat(value) * (value.trim().endsWith('ms') ? 1 : 1000);
    }

    return { layout, show };
})();

/* SVG 영어 슬로건과 밑줄 손글씨 연출 */
// 슬로건이 화면에 들어오면 글자별 획과 밑줄을 순서대로 한 번 그린다.
(() => {
    const signature = document.querySelector('.brand-message-signature');
    if (!signature || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    signature.classList.add('is-writing-ready');
    const observer = new IntersectionObserver(revealSignature, {
        threshold: 0.4,
        rootMargin: brandMobileReveal.layout.matches ? '0px 0px -18% 0px' : '0px 0px -8% 0px'
    });
    observer.observe(signature);

    // 화면에 충분히 보이면 SVG 마스크의 획 쓰기를 시작하고 재실행을 막는다.
    function revealSignature(entries) {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.unobserve(signature);
        const style = getComputedStyle(signature);
        const speed = parseFloat(style.getPropertyValue('--signature-speed')) || 1.5;
        const lineDuration = parseFloat(style.getPropertyValue('--signature-line-duration')) || 0.575;
        brandMobileReveal.show(signature, [signature], () => {
            signature.classList.add('is-written');
        }, (4.7 / speed + 0.15 + lineDuration) * 1000);
    }
})();

/* 브랜드 페이지 문구·발자국·캐릭터 스크롤 등장 */
// 화면에 들어온 콘텐츠를 종류별로 한 번만 보여주고 기존 배경 좌표는 유지한다.
(() => {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const groups = new Map();
    const observer = new IntersectionObserver(revealGroups, {
        threshold: 0.12,
        rootMargin: brandMobileReveal.layout.matches ? '0px 0px -18% 0px' : '0px 0px -8% 0px'
    });

    /* 맨 위 브랜드 로고와 소개 문구 */
    const introLogo = document.querySelector('.brand-intro-logo');
    addRevealGroup(introLogo, [introLogo], 'intro');
    const introCopy = document.querySelector('.brand-intro-description');
    addRevealGroup(introCopy, introCopy?.querySelectorAll('p'), 'intro', 0.75, 0.6);

    /* 시작 이야기 제목과 문구 */
    const storyCopy = document.querySelector('.brand-story-copy');
    addRevealGroup(storyCopy, storyCopy?.querySelectorAll('h2, p'), 'rise', 0, 0.15);

    /* 캐릭터 머리가 화면 아래에서 보이면 가까운 발자국부터 위쪽으로 찍기 */
    const storyPaws = getBottomUpPaws('.brand-story-paws');
    const mascot = document.querySelector('.brand-story-mascot');
    prepareRevealTargets([mascot], 'character');
    const storyPawTargets = prepareRevealTargets(storyPaws, 'paw', brandMobileReveal.layout.matches ? 0.25 : 0, 0.18);
    observeMascotEntrance(mascot, storyPawTargets);

    /* 초코 캐릭터는 단독으로, 말차와 딸기는 모든 화면에서 동시에 표시 */
    const chocolate = document.querySelector('.brand-scene-mascot-chocolate');
    addRevealGroup(chocolate, [chocolate], 'character');
    const matcha = document.querySelector('.brand-scene-mascot-matcha');
    const strawberry = document.querySelector('.brand-scene-mascot-strawberry');
    addRevealGroup(strawberry, [matcha, strawberry], 'character');

    /* 고객 메시지 위 발자국도 아래쪽부터 순서대로 찍기 */
    const messagePaws = getBottomUpPaws('.brand-message-paws');
    addRevealGroup(messagePaws[0], messagePaws, 'paw', 0, 0.18);

    /* 세 가지 즐거움 제목과 케이크·설명 */
    const joyTitle = document.querySelector('.brand-joy-title');
    addRevealGroup(joyTitle, [joyTitle], 'rise');
    document.querySelectorAll('.brand-joy-item').forEach((card) => {
        addRevealGroup(card, card.querySelectorAll('h3, img, p'), 'rise', 0, 0.12);
    });

    /* 고객 메시지 문구 */
    const messageCopy = document.querySelector('.brand-message-copy');
    addRevealGroup(messageCopy, messageCopy?.querySelectorAll('h2, p'), 'rise', 0, 0.15);

    /* 푸터 강아지 네 마리 */
    const footerCharacters = document.querySelector('.footer-characters');
    addRevealGroup(footerCharacters, footerCharacters?.querySelectorAll('img'), 'peek', 0, 0.4);

    // 발자국을 화면 아래쪽에서 위쪽 순서로 정렬한다.
    function getBottomUpPaws(selector) {
        return [...document.querySelectorAll(`${selector} .brand-paw`)]
            .sort((a, b) => b.offsetTop - a.offsetTop);
    }

    // 콘텐츠에 효과와 시간차를 지정하되 아직 재생하지 않는다.
    function prepareRevealTargets(elements, effect, delay = 0, interval = 0) {
        const targets = [...elements].filter(Boolean);
        const mobile = brandMobileReveal.layout.matches;
        const baseDelay = mobile && effect === 'intro' ? 0 : delay;
        const step = mobile ? Math.min(interval, effect === 'peek' ? 0.22 : 0.18) : interval;
        targets.forEach((element, index) => {
            element.dataset.brandReveal = effect;
            element.style.setProperty('--brand-reveal-delay', `${baseDelay + index * step}s`);
            element.classList.add('is-reveal-ready');
        });
        return targets;
    }

    // 머리가 화면 아래에서 보이기 시작하면 캐릭터 등장과 발자국 찍기를 함께 재생한다.
    function observeMascotEntrance(character, targets) {
        if (!character || !targets.length) return;
        const image = character.querySelector('img') || character;
        const entranceObserver = new IntersectionObserver(revealOnHeadEntry, {
            threshold: 0.04,
            rootMargin: '0px'
        });
        entranceObserver.observe(image);

        // 머리가 보이면 캐릭터를 드러내고 아래쪽 발부터 한 번 표시한다.
        function revealOnHeadEntry(entries) {
            if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.04)) return;
            entranceObserver.disconnect();
            brandMobileReveal.show(image, [character, ...targets], () => {
                character.classList.add('is-reveal-visible');
                targets.forEach((paw) => paw.classList.add('is-reveal-visible'));
            });
        }
    }

    // 콘텐츠 그룹에 효과와 시간차를 지정하고 화면 진입을 관찰한다.
    function addRevealGroup(trigger, elements, effect, delay = 0, interval = 0) {
        if (!trigger || !elements) return;
        const targets = prepareRevealTargets(elements, effect, delay, interval);
        if (!targets.length) return;
        if (trigger.matches('.brand-joy-item')) trigger.classList.add('is-joy-reveal-ready');
        groups.set(trigger, targets);
        observer.observe(trigger);
    }

    // 충분히 보이는 그룹을 순서대로 드러내고 관찰을 해제해 반복을 막는다.
    function revealGroups(entries) {
        entries.forEach((entry) => {
            if (!entry.isIntersecting || entry.intersectionRatio < 0.12) return;
            const targets = groups.get(entry.target);
            if (!targets) return;
            groups.delete(entry.target);
            observer.unobserve(entry.target);
            brandMobileReveal.show(entry.target, targets, () => {
                if (entry.target.matches('.brand-joy-item')) entry.target.classList.add('is-joy-reveal-visible');
                targets.forEach((element) => element.classList.add('is-reveal-visible'));
            });
        });
    }
})();
