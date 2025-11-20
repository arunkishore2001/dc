document.getElementById("scanBtn").addEventListener("click", startScan);

async function fetchMetadata(url) {
    try {
        const apiURL = "/api/check?url=" + encodeURIComponent(url);

        const response = await fetch(apiURL);
        const data = await response.json();

        const parser = new DOMParser();
        const doc = parser.parseFromString(data.html, "text/html");

        const titles = [...doc.querySelectorAll("title")];
        const descriptions = [...doc.querySelectorAll('meta[name="description"]')];

        return {
            url,
            title: titles[0]?.innerText.trim() || "No Title",
            description: descriptions[0]?.content?.trim() || "No Description",
            titleCount: titles.length,
            descCount: descriptions.length
        };

    } catch (e) {
        console.log("ERROR:", e);
        return {
            url,
            title: "ERROR",
            description: "ERROR",
            titleCount: 0,
            descCount: 0
        };
    }
}

async function startScan() {
    const urls = document
        .getElementById("urlInput")
        .value.split("\n")
        .map(u => u.trim())
        .filter(u => u !== "");

    if (urls.length === 0) {
        alert("Enter URLs first!");
        return;
    }

    const bar = document.getElementById("progressBar");
    const container = document.getElementById("progressContainer");
    const text = document.getElementById("progressText");

    container.style.display = "block";
    text.style.display = "block";

    let results = [];
    let done = 0;

    for (let url of urls) {
        let meta = await fetchMetadata(url);
        results.push(meta);

        done++;
        let percent = Math.round((done / urls.length) * 100);
        bar.style.width = percent + "%";
        text.innerText = `Scanning... ${percent}%`;
    }

    text.innerText = "Completed!";
    showResults(results);
}

function showResults(data) {
    let html = `
        <table>
        <tr>
            <th>Type</th>
            <th>Value</th>
            <th>URLs</th>
        </tr>
    `;

    const titleGroup = {};
    const descGroup = {};

    data.forEach(i => {
        (titleGroup[i.title] = titleGroup[i.title] || []).push(i.url);
        (descGroup[i.description] = descGroup[i.description] || []).push(i.url);
    });

    // Duplicate titles
    for (const title in titleGroup) {
        if (titleGroup[title].length > 1) {
            html += `
                <tr>
                    <td>Duplicate Title</td>
                    <td>${title}</td>
                    <td>${titleGroup[title].join("<br>")}</td>
                </tr>
            `;
        }
    }

    // Duplicate descriptions
    for (const desc in descGroup) {
        if (descGroup[desc].length > 1) {
            html += `
                <tr>
                    <td>Duplicate Description</td>
                    <td>${desc}</td>
                    <td>${descGroup[desc].join("<br>")}</td>
                </tr>
            `;
        }
    }

    // Single-page duplicates
    html += `
        <tr><th colspan="3">Single-Page Duplicate Tags</th></tr>
    `;

    data.forEach(i => {
        let issues = [];

        if (i.titleCount > 1) issues.push("⚠ Multiple <title> tags");
        if (i.descCount > 1) issues.push("⚠ Multiple meta descriptions");

        html += `
            <tr>
                <td>${i.url}</td>
                <td colspan="2">${issues.length ? issues.join("<br>") : "No issues"}</td>
            </tr>
        `;
    });

    html += "</table>";
    document.getElementById("result").innerHTML = html;
}
