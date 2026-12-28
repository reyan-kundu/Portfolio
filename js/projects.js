(function () {
    const projects = window.PROJECTS_DATA || [];
    const gridEl = document.getElementById("projects-grid");
    const filterButtons = document.querySelectorAll(".p-filter");

    if (!gridEl) return;

    function renderProjects(filterValue) {
        gridEl.innerHTML = "";

        const filtered = projects.filter((p) => {
            if (filterValue === "all") return true;
            return p.domain === filterValue;
        });

        if (filtered.length === 0) {
            gridEl.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #777873; font-family: 'DM Sans', sans-serif; font-size: 14px;">
                    No projects found in this category.
                </div>
            `;
            return;
        }

        filtered.forEach((p) => {
            const card = document.createElement("div");
            card.className = "project-card";

            const tagsHtml = p.tags
                .map((t) => `<span class="p-tag">${t}</span>`)
                .join("");


            const teamLabel =
                p.team === "duo"
                    ? "Duo"
                    : p.team === "team"
                        ? (p.teamSize ? `Team · ${p.teamSize}` : "Team")
                        : "";

            const teamMeta = p.role ? `${teamLabel} · ${p.role}` : teamLabel;

            card.innerHTML = `
                <div class="p-card-header">
                    <span class="p-card-meta">${p.code} // ${p.year}</span>
                    <span class="p-card-status p-card-status--${p.status}">
                        <span class="p-card-status-dot"></span>
                        ${p.statusText}
                    </span>
                </div>
                <div class="p-card-media">
                    <img src="${p.image}" alt="${p.title}" loading="lazy"
                         onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="p-card-media-placeholder" style="display: none;">
                        <span>[${p.title}]</span>
                        <span style="font-size: 9px; margin-top: 4px; opacity: 0.7;">${p.image}</span>
                    </div>
                </div>
                <div class="p-card-body">
                    <h3 class="p-card-title">${p.title}</h3>
                    <p class="p-card-desc">${p.desc}</p>
                    <div class="p-card-tags">
                        ${tagsHtml}
                    </div>
                    <div class="p-card-footer">
                        <a href="${p.linkUrl}" class="p-card-link" target="_blank" rel="noopener noreferrer">
                            ${p.linkText}
                        </a>
                        <span class="p-card-team">${teamMeta}</span>
                    </div>
                </div>
            `;

            gridEl.appendChild(card);
        });
    }

    // Filter event listeners
    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            filterButtons.forEach((b) => b.classList.remove("is-active"));
            btn.classList.add("is-active");

            const filterValue = btn.dataset.filter;
            renderProjects(filterValue);
        });
    });

    // Initial render
    renderProjects("all");
})();