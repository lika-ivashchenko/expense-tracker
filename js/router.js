function decodeParam(value) {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

function categoryHref(category) {
    return `#/category/${encodeURIComponent(category)}`;
}

// Зіставляє шлях із патернами таблиці маршрутів і витягує параметри виду :category
function matchRoute(routes, path) {
    const pathParts = path.split('/').filter(Boolean);

    for (const route of routes) {
        const routeParts = route.path.split('/').filter(Boolean);
        if (routeParts.length !== pathParts.length) continue;

        const params = {};
        const isMatch = routeParts.every((part, i) => {
            if (part.startsWith(':')) {
                params[part.slice(1)] = decodeParam(pathParts[i]);
                return true;
            }
            return part === pathParts[i];
        });
        if (isMatch) return { view: route.view, params };
    }
    return null;
}

function highlightNav(path) {
    document.querySelectorAll('nav a').forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === `#${path}`);
    });
}

// Слухає hashchange й передає поточний маршрут у onRoute; невідомий шлях дає подання notFound
function createRouter(routes, onRoute) {
    const resolve = () => {
        const path = location.hash.slice(1) || '/';
        onRoute(matchRoute(routes, path) ?? { view: 'notFound', params: {} });
        highlightNav(path);
        window.scrollTo(0, 0);
    };

    window.addEventListener('hashchange', resolve);
    resolve();
}
