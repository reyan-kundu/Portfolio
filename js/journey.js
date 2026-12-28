(function () {
    const allNodes = window.JOURNEY_NODES || [];
    if (!allNodes.length) return;

    /* ============================================================
     * COLLAPSED PREVIEW CONTROLS (Main Page Inline View)
     * 1. INLINE_ROOT_IDS: Starting spine nodes shown on the main page.
     * 2. HIDDEN_INLINE_DOMAINS: Domain IDs under "iitm" to hide on the main page.
     * 3. Per-node override: Add `showInPreview: false` to any node in journey-data.js.
     * ============================================================ */
    const INLINE_ROOT_IDS = ["iitm"];
    const HIDDEN_INLINE_DOMAINS = new Set([
        // Example: "track-product"
    ]);

    const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
    const highlightedBranches = new Set(
        allNodes.filter((n) => n.defaultHighlight).map((n) => n.branch)
    );

    let selectedId = null;
    let isCardOpen = false;
    let activeFilter = "all";
    let expandedMobileBranchId = null;

    const instances = [
        {
            mode: "inline",
            viewport: document.getElementById("journey-inline-viewport"),
            canvas: document.getElementById("journey-inline-canvas"),
            card: document.getElementById("journey-inline-card")
        },
        {
            mode: "modal",
            viewport: document.getElementById("journey-modal-viewport"),
            canvas: document.getElementById("journey-modal-canvas"),
            card: document.getElementById("journey-modal-card")
        }
    ];

    function isMobileView() {
        return window.innerWidth <= 820;
    }

    function shouldUseVertical(mode) {
        return isMobileView() && mode === "inline";
    }

    function getDescendants(rootId, previewOnly = false) {
        const result = [];
        const queue = allNodes.filter(
            (n) => n.parent === rootId && (!previewOnly || n.showInPreview !== false)
        );
        const seen = new Set();

        while (queue.length) {
            const current = queue.shift();
            if (seen.has(current.id)) continue;
            seen.add(current.id);
            result.push(current);
            allNodes.forEach((n) => {
                if (
                    n.parent === current.id &&
                    !seen.has(n.id) &&
                    (!previewOnly || n.showInPreview !== false)
                ) {
                    queue.push(n);
                }
            });
        }
        return result;
    }

    function getVisibleNodes(mode) {
        if (mode !== "inline") return allNodes;

        const inlineIds = new Set(INLINE_ROOT_IDS);
        const domainRoots = allNodes.filter(
            (n) =>
                n.parent === "iitm" &&
                !HIDDEN_INLINE_DOMAINS.has(n.id) &&
                n.showInPreview !== false
        );

        domainRoots.forEach((domain) => {
            inlineIds.add(domain.id);
            if (!isMobileView() || expandedMobileBranchId === domain.id) {
                getDescendants(domain.id, true).forEach((desc) => inlineIds.add(desc.id));
            }
        });

        return allNodes.filter((n) => inlineIds.has(n.id) && n.showInPreview !== false);
    }

    function matchesFilter(node) {
        if (activeFilter === "all") return true;
        if (activeFilter === "main") return node.status === "main" || node.status === "current";
        if (activeFilter === "frontier") return node.status === "frontier" || node.status === "current";
        return true;
    }

    function createSvgEl(tag, attrs = {}) {
        const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        return el;
    }

    function wrapTitle(text, maxChars) {
        const words = text.split(" ");
        const lines = [];
        let current = "";

        words.forEach((word) => {
            if ((current + " " + word).trim().length <= maxChars) {
                current = (current + " " + word).trim();
            } else {
                if (current) lines.push(current);
                current = word;
            }
        });
        if (current) lines.push(current);
        return lines.slice(0, 2);
    }

    function getLayout(visibleNodes, useVertical, isMobileModal) {
        const positions = new Map();

        if (!useVertical) {
            const xScale = isMobileModal ? 1.25 : 1.45;
            const minX = Math.min(...visibleNodes.map((n) => n.x));
            const offsetX = minX * xScale - 70;

            visibleNodes.forEach((n) => {
                positions.set(n.id, {
                    x: Math.round(n.x * xScale - offsetX),
                    y: n.y
                });
            });

            const maxX = Math.max(...Array.from(positions.values()).map((p) => p.x)) + 220;
            const maxY = Math.max(...Array.from(positions.values()).map((p) => p.y)) + 80;
            return { positions, width: maxX, height: Math.max(410, maxY) };
        }

        const visibleSet = new Set(visibleNodes.map((n) => n.id));
        const childrenMap = new Map();
        visibleNodes.forEach((n) => childrenMap.set(n.id, []));

        const roots = [];
        visibleNodes.forEach((n) => {
            if (n.parent && visibleSet.has(n.parent)) {
                childrenMap.get(n.parent).push(n);
            } else {
                roots.push(n);
            }
        });

        const baseX = 36;
        const indentStep = 36;
        const rowGap = 68;
        let currentY = 36;

        function placeSubtree(node, depth) {
            const x = baseX + depth * indentStep;
            positions.set(node.id, { x, y: currentY });
            currentY += rowGap;

            const children = childrenMap.get(node.id) || [];
            if (children.length === 0) return;

            if (children.length === 1) {
                placeSubtree(children[0], depth);
                return;
            }

            const isHistoricalFork = children.some((c) => c.status === "muted");
            if (isHistoricalFork) {
                const mutedKids = children.filter((c) => c.status === "muted");
                const mainKids = children.filter((c) => c.status !== "muted");
                mutedKids.forEach((child) => placeSubtree(child, depth + 1));
                mainKids.forEach((child) => placeSubtree(child, depth));
            } else {
                children.forEach((child) => placeSubtree(child, depth + 1));
            }
        }

        roots.forEach((root) => placeSubtree(root, 0));

        return { positions, width: 360, height: Math.max(360, currentY + 20) };
    }

    function buildCurvePath(p1, p2, useVertical) {
        if (!useVertical) {
            const dx = p2.x - p1.x;
            const cx1 = p1.x + dx * 0.55;
            const cx2 = p2.x - dx * 0.45;
            return `M ${p1.x} ${p1.y} C ${cx1} ${p1.y}, ${cx2} ${p2.y}, ${p2.x} ${p2.y}`;
        }

        if (p1.x === p2.x) {
            return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
        }

        const radius = Math.min(20, Math.abs(p2.x - p1.x) * 0.6, (p2.y - p1.y) * 0.5);
        const cornerY = p2.y - radius;
        return `M ${p1.x} ${p1.y} L ${p1.x} ${cornerY} Q ${p1.x} ${p2.y}, ${p1.x + radius} ${p2.y} L ${p2.x} ${p2.y}`;
    }

    function renderCard(cardEl) {
        if (!cardEl) return;

        if (!isCardOpen || !selectedId || !nodeMap.has(selectedId)) {
            cardEl.classList.remove("is-open");
            cardEl.innerHTML = "";
            return;
        }

        const node = nodeMap.get(selectedId);
        const isBranchHighlighted = highlightedBranches.has(node.branch);
        cardEl.classList.add("is-open");

        cardEl.innerHTML = `
            <div class="j-card-top">
                <div class="j-card-meta">
                    <span class="j-card-badge">${node.tag}</span>
                    <span class="j-card-year">${node.year}</span>
                </div>
                <button class="j-card-close" type="button" aria-label="Close details">&times;</button>
            </div>
            <h3 class="j-card-title">${node.title}</h3>
            <div class="j-card-media">
                <img src="${node.image}" alt="${node.title}" loading="lazy"
                     onerror="this.parentElement.innerHTML='<span class=\\'j-card-placeholder\\'>[Certificate / Photo Placeholder]<br>${node.image}</span>'">
            </div>
            <p class="j-card-desc">${node.desc}</p>
            <div class="j-card-actions">
                <button class="j-card-btn ${isBranchHighlighted ? "is-on" : ""}" type="button" data-toggle-branch="${node.branch}">
                    ${isBranchHighlighted ? "Dehighlight Branch" : "Highlight Branch"}
                </button>
                <a class="j-card-btn" href="${node.certLink}" target="_blank" rel="noopener noreferrer">
                    Details &rarr;
                </a>
            </div>
        `;

        const closeCardBtn = cardEl.querySelector(".j-card-close");
        if (closeCardBtn) {
            closeCardBtn.addEventListener("click", () => {
                isCardOpen = false;
                selectedId = null;
                renderAll();
            });
        }

        const toggleBtn = cardEl.querySelector("[data-toggle-branch]");
        if (toggleBtn) {
            toggleBtn.addEventListener("click", () => {
                const branchName = toggleBtn.dataset.toggleBranch;
                if (highlightedBranches.has(branchName)) {
                    highlightedBranches.delete(branchName);
                } else {
                    highlightedBranches.add(branchName);
                }
                renderAll();
            });
        }
    }

    function openCardFor(nodeId) {
        if (selectedId === nodeId && isCardOpen) {
            isCardOpen = false;
            selectedId = null;
        } else {
            selectedId = nodeId;
            isCardOpen = true;
        }
        renderAll();
    }

    function renderGraph(instance) {
        const { mode, canvas } = instance;
        if (!canvas) return;

        const useVertical = shouldUseVertical(mode);
        const isMobileModal = isMobileView() && mode === "modal";
        const visibleNodes = getVisibleNodes(mode);
        if (!visibleNodes.length) return;

        const { positions, width, height } = getLayout(visibleNodes, useVertical, isMobileModal);

        canvas.style.width = useVertical ? "100%" : `${width}px`;
        canvas.innerHTML = "";

        const svg = createSvgEl("svg", {
            class: "journey-svg",
            width: useVertical ? "100%" : width,
            height: height,
            viewBox: `0 0 ${width} ${height}`,
            preserveAspectRatio: "xMinYMin meet"
        });

        visibleNodes.forEach((node) => {
            if (!node.parent || !positions.has(node.parent)) return;
            const p1 = positions.get(node.parent);
            const p2 = positions.get(node.id);
            const pathClass = [
                "j-edge",
                `j-edge--${node.status === "current" ? "main" : node.status}`,
                highlightedBranches.has(node.branch) ? "is-highlighted" : "",
                !matchesFilter(node) ? "is-dimmed" : ""
            ].filter(Boolean).join(" ");

            svg.appendChild(
                createSvgEl("path", {
                    d: buildCurvePath(p1, p2, useVertical),
                    class: pathClass
                })
            );
        });

        visibleNodes.forEach((node) => {
            const pos = positions.get(node.id);
            const groupClass = [
                "j-node",
                `j-node--${node.status}`,
                node.id === selectedId ? "is-selected" : "",
                highlightedBranches.has(node.branch) ? "is-highlighted" : "",
                !matchesFilter(node) ? "is-dimmed" : ""
            ].filter(Boolean).join(" ");

            const g = createSvgEl("g", {
                class: groupClass,
                transform: `translate(${pos.x}, ${pos.y})`,
                tabindex: "0",
                role: "button",
                "aria-label": `${node.year}: ${node.title}`
            });

            const dotR = useVertical ? (node.status === "current" ? 8 : 6.5) : (node.status === "current" ? 6 : 5);
            const ringR = useVertical ? 13 : 10;

            g.appendChild(createSvgEl("circle", { class: "j-node-ring", r: ringR }));
            g.appendChild(createSvgEl("circle", { class: "j-node-dot", r: dotR }));

            const hiddenDescCount = getDescendants(node.id, mode === "inline").length;
            const isDomainRoot = useVertical && node.parent === "iitm" && hiddenDescCount > 0;
            const isExpanded = expandedMobileBranchId === node.id;
            const shouldExpandOnClick = isDomainRoot && node.expandOnClick !== false;
            const shouldOpenCardOnClick =
                node.cardOnClick !== undefined ? node.cardOnClick : !shouldExpandOnClick;

            if (useVertical) {
                const yearText = createSvgEl("text", {
                    class: "j-node-year",
                    x: 18,
                    y: -5,
                    "text-anchor": "start"
                });
                yearText.textContent = node.year;
                g.appendChild(yearText);

                if (isDomainRoot) {
                    const badgeLabel = isExpanded ? "−" : `+${hiddenDescCount}`;
                    const badgeX = 56;
                    g.appendChild(createSvgEl("rect", {
                        class: "j-node-badge-bg",
                        x: badgeX,
                        y: -16,
                        width: 28,
                        height: 16,
                        rx: 4
                    }));
                    const badgeText = createSvgEl("text", {
                        class: "j-node-badge-text",
                        x: badgeX + 14,
                        y: -4,
                        "text-anchor": "middle"
                    });
                    badgeText.textContent = badgeLabel;
                    g.appendChild(badgeText);
                }

                const titleText = createSvgEl("text", {
                    class: "j-node-title",
                    x: 18,
                    y: 13,
                    "text-anchor": "start"
                });
                titleText.textContent = node.title;
                g.appendChild(titleText);

                const notesActive = isCardOpen && selectedId === node.id;
                const notesText = createSvgEl("text", {
                    class: `j-node-notes ${notesActive ? "is-active" : ""}`,
                    x: 332,
                    y: 13,
                    "text-anchor": "end",
                    tabindex: "0",
                    role: "button",
                    "aria-label": `Open notes for ${node.title}`
                });
                notesText.textContent = "Notes";

                const notesAction = (e) => {
                    e.stopPropagation();
                    openCardFor(node.id);
                };
                notesText.addEventListener("click", notesAction);
                notesText.addEventListener("keydown", (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        notesAction(e);
                    }
                });
                g.appendChild(notesText);
            } else {
                const isSideLabel = node.status === "frontier" || node.status === "muted";
                const yearText = createSvgEl("text", {
                    class: "j-node-year",
                    x: 0,
                    y: -15,
                    "text-anchor": "middle"
                });
                yearText.textContent = node.year;
                g.appendChild(yearText);

                const titleText = createSvgEl("text", {
                    class: "j-node-title",
                    x: isSideLabel ? 14 : 0,
                    y: isSideLabel ? 4 : 23,
                    "text-anchor": isSideLabel ? "start" : "middle"
                });

                if (isSideLabel) {
                    titleText.textContent = node.title;
                } else {
                    const lines = wrapTitle(node.title, 18);
                    lines.forEach((line, i) => {
                        const tspan = createSvgEl("tspan", { x: 0, dy: i === 0 ? 0 : 14 });
                        tspan.textContent = line;
                        titleText.appendChild(tspan);
                    });
                }
                g.appendChild(titleText);
            }

            const selectNode = () => {
                if (shouldExpandOnClick) {
                    expandedMobileBranchId = expandedMobileBranchId === node.id ? null : node.id;
                    if (selectedId === node.id) {
                        selectedId = null;
                    }
                    renderAll();
                    return;
                }

                if (shouldOpenCardOnClick) {
                    openCardFor(node.id);
                } else {
                    selectedId = selectedId === node.id ? null : node.id;
                    renderAll();
                }
            };

            g.addEventListener("click", selectNode);
            g.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    selectNode();
                }
            });

            svg.appendChild(g);
        });

        canvas.appendChild(svg);
    }

    function renderAll() {
        instances.forEach((inst) => {
            renderGraph(inst);
            renderCard(inst.card);
        });
    }

    function scrollToRecent(instance) {
        const { mode, viewport } = instance;
        if (!viewport) return;
        const useVertical = shouldUseVertical(mode);
        const isMobileModal = isMobileView() && mode === "modal";
        const visibleNodes = getVisibleNodes(mode);
        if (!visibleNodes.length) return;

        const { positions } = getLayout(visibleNodes, useVertical, isMobileModal);
        const focusPos = positions.get("iitm");
        if (!focusPos) return;

        if (useVertical) {
            viewport.scrollTop = Math.max(0, focusPos.y - 40);
        } else {
            viewport.scrollLeft = Math.max(0, focusPos.x - viewport.clientWidth * 0.4);
        }
    }

    const filterButtons = document.querySelectorAll(".j-filter");
    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            activeFilter = btn.dataset.filter;
            filterButtons.forEach((b) => {
                b.classList.toggle("is-active", b.dataset.filter === activeFilter);
            });
            renderAll();
        });
    });

    const modal = document.getElementById("journey-modal");
    const openBtn = document.getElementById("open-journey-modal");
    const closeBtn = document.getElementById("close-journey-modal");
    const backdrop = document.getElementById("journey-modal-backdrop");

    function openModal() {
        if (!modal) return;
        isCardOpen = false;
        selectedId = null;
        modal.hidden = false;
        modal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";
        renderAll();
        scrollToRecent(instances[1]);
    }

    function closeModal() {
        if (!modal) return;
        modal.hidden = true;
        modal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
    }

    if (openBtn) openBtn.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (backdrop) backdrop.addEventListener("click", closeModal);

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal && !modal.hidden) closeModal();
    });

    instances.forEach(({ viewport, mode }) => {
        if (!viewport) return;
        let isDown = false;
        let startX = 0;
        let scrollStart = 0;

        viewport.addEventListener("mousedown", (e) => {
            if (shouldUseVertical(mode)) return;
            isDown = true;
            startX = e.pageX - viewport.offsetLeft;
            scrollStart = viewport.scrollLeft;
        });
        window.addEventListener("mouseup", () => { isDown = false; });
        viewport.addEventListener("mousemove", (e) => {
            if (!isDown || shouldUseVertical(mode)) return;
            e.preventDefault();
            const x = e.pageX - viewport.offsetLeft;
            viewport.scrollLeft = scrollStart - (x - startX);
        });
    });

    let lastMobile = isMobileView();
    window.addEventListener("resize", () => {
        const nowMobile = isMobileView();
        if (nowMobile !== lastMobile) {
            lastMobile = nowMobile;
            renderAll();
            scrollToRecent(instances[0]);
        }
    });

    renderAll();
    scrollToRecent(instances[0]);
})();