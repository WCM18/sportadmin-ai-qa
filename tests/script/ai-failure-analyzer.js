const fs = require('fs');

async function analyzeFailures() {
  if (!fs.existsSync('test-results.json')) {
    console.log('Ingen test-results.json hittades.');
    return;
  }

  const report = JSON.parse(fs.readFileSync('test-results.json', 'utf8'));
  const failures = [];

  // Samla ihop alla misslyckade tester från Playwright-rapporten
  function collectFailures(suites) {
    for (const suite of suites || []) {
      for (const spec of suite.specs || []) {
        if (!spec.ok) {
          const errorMsg = spec.tests?.[0]?.results?.[0]?.error?.message || 'Okänt fel';
          failures.push({ title: spec.title, error: errorMsg });
        }
      }
      collectFailures(suite.suites);
    }
  }
  collectFailures(report.suites);

  if (failures.length === 0) {
    console.log('Inga misslyckade tester att analysera!');
    return;
  }

  const prompt = `
    Du är en Senior QA Automation Engineer. Analysera dessa misslyckade Playwright-tester:
    ${JSON.stringify(failures, null, 2)}

    Svara kortfattat på svenska i Markdown med:
    1. Trolig rotfelsorsak (produktionsbugg, ändrad selektor eller miljöproblem).
    2. Konkret förslag på kodfix.
  `;

  const aiRes = await fetch('https://openai.com', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }]
    })
  });

  const aiData = await aiRes.json();
  const analysis = aiData.choices?.[0]?.message?.content || 'Kunde inte generera AI-analys.';

  console.log('\n--- 🤖 AI ANALYS ---\n', analysis);

  // Om vi kör i en Pull Request på GitHub -> posta som kommentar i PR:en
  if (process.env.GITHUB_TOKEN && process.env.PR_NUMBER && process.env.GITHUB_REPOSITORY) {
    await fetch(`https://github.com{process.env.GITHUB_REPOSITORY}/issues/${process.env.PR_NUMBER}/comments`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GITHUB_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        body: `### 🤖 AI QA Triage – Analys av misslyckade tester\n\n${analysis}`
      })
    });
  }
}

analyzeFailures();
