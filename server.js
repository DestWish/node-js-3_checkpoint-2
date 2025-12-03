const express = require("express");
const https = require("https");

const app = express();
const PORT = 3000;

/**
 * Маршрут:
 *   http://localhost:3000/10/news/for/business
 */
app.get("/:count/news/for/:category", (req, res) => {
    const count = parseInt(req.params.count);
    const category = req.params.category;

    const allowed = ["business", "economic", "finances", "politics", "auto"];
    if (!allowed.includes(category)) {
        return res.status(400).send("Unknown category");
    }
    if (isNaN(count) || count <= 0) {
        return res.status(400).send("Count must be a positive number");
    }

    // 1) RSS Ведомостей
    const rssUrl = `https://www.vedomosti.ru/rss/rubric/${category}`;

    // 2) URL RSS2JSON
    const apiUrl = `https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`;

    // 3) Делаем запрос через https.get
    https.get(apiUrl, (apiRes) => {
        let rawData = "";

        apiRes.on("data", (chunk) => {
            rawData += chunk;
        });

        apiRes.on("end", () => {
            try {
                const data = JSON.parse(rawData);

                if (!data.items) {
                    return res.status(500).send("Invalid RSS2JSON response");
                }

                const items = data.items.slice(0, count);

                // 4) Генерируем HTML вручную через шаблонные строки
                let htmlItems = items.map(item => `
                    <dt>${item.title}</dt>
                    <dd>${item.description}</dd>
                `).join("");

                const html = `
                    <html>
                    <head>
                        <meta charset="UTF-8">
                        <title>${category} news</title>
                    </head>
                    <body>
                        <h3>${count} последних новостей из категории ${category}</h3>
                        <dl>
                            ${htmlItems}
                        </dl>
                    </body>
                    </html>
                `;

                // 5) Отправляем HTML
                res.send(html);

            } catch (err) {
                res.status(500).send("Failed to parse API response: " + err.message);
            }
        });

    }).on("error", (err) => {
        res.status(500).send("HTTPS request error: " + err.message);
    });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
