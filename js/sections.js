(function () {
    const copyBtn = document.getElementById("contact-copy-btn");
    const emailLink = document.getElementById("contact-email-addr");

    if (copyBtn && emailLink) {
        copyBtn.addEventListener("click", async () => {
            const addr = emailLink.textContent.trim();
            try {
                await navigator.clipboard.writeText(addr);
            } catch {
                const tmp = document.createElement("textarea");
                tmp.value = addr;
                document.body.appendChild(tmp);
                tmp.select();
                document.execCommand("copy");
                document.body.removeChild(tmp);
            }

            copyBtn.textContent = "Copied";
            copyBtn.classList.add("is-copied");
            setTimeout(() => {
                copyBtn.textContent = "Copy";
                copyBtn.classList.remove("is-copied");
            }, 1800);
        });
    }

    const form = document.getElementById("portfolio-contact-form");
    const statusEl = document.getElementById("portfolio-contact-status");

    if (form && statusEl) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const name = document.getElementById("pf-name").value.trim();
            const email = document.getElementById("pf-email").value.trim();
            const msg = document.getElementById("pf-msg").value.trim();
            const target = emailLink ? emailLink.textContent.trim() : "hello@reyankundu.com";

            const gmailUrl =
                `https://mail.google.com/mail/?view=cm&fs=1` +
                `&to=${encodeURIComponent(target)}` +
                `&su=${encodeURIComponent(`Portfolio inquiry from ${name}`)}` +
                `&body=${encodeURIComponent(`${msg}\n\nFrom: ${name} (${email})`)}`;

            window.open(gmailUrl, "_blank", "noopener,noreferrer");
            statusEl.textContent = "Opened Gmail compose in a new tab.";
            form.reset();
        });
    }
})();