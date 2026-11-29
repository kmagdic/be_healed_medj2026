/**
 * HWP Međugorje — automatsko dodavanje HR titlova na Google Drive videe
 * Pokreni na svom Macu: node add_captions.js
 * Potrebno: npm install playwright
 */

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');

const BRAVE_PATH = '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser';
const BRAVE_PROFILE = path.join(os.homedir(), 'Library/Application Support/BraveSoftware/Brave-Browser');
const TMP = path.join(os.tmpdir(), 'hwp_captions');

const PAIRS = [
  {
    day: 'Utorak (DOE)',
    videoId: '1d-tI2qyrSXzpu0v2wTClHLPYv1NXd9WI',
    srtId:   '1VyznjW_lg0-5-JogECo8uCRA8KntVkC8',
    srtName: 'hwp_tue_hr.srt',
  },
  {
    day: 'Srijeda',
    videoId: '12N9j0jS9D4JBslsfkQh-ijh0Op43d7CP',
    srtId:   '1XR7-nACoUlNYqq18x91VGGjtZDjBjSGr',
    srtName: 'hwp_wed_hr.srt',
  },
  {
    day: 'Četvrtak',
    videoId: '1LfbVor4srUGFPvC7s-3vXCFDfA41Z0oM',
    srtId:   '1P1qKKIhn5t1SYhFbzPjNg0g9NWI4oxSo',
    srtName: 'hwp_thu_hr.srt',
  },
  {
    day: 'Petak',
    videoId: '1-kvSrQ574gUeS6n0oICshOlEAlT-nNGg',
    srtId:   '1bBei0RAd_csyijW1npSRw-CBqrq_HPIK',
    srtName: 'hwp_fri_hr.srt',
  },
  {
    day: 'Subota',
    videoId: '1BtARMgKHpnPZe6MY3ziQQXuEM7jw6_la',
    srtId:   '1CsaAqaOwGnSjTo0B-50lcUeTPW-iJ_aR',
    srtName: 'hwp_sat_hr.srt',
  },
];

async function downloadSrt(page, srtId, localPath) {
  const url = `https://drive.google.com/uc?export=download&id=${srtId}`;
  const response = await page.goto(url);
  const body = await response.body();
  fs.writeFileSync(localPath, body);
  console.log(`  ↓ Preuzeto: ${path.basename(localPath)} (${(body.length/1024).toFixed(0)}KB)`);
}

async function addCaption(page, videoId, srtPath, dayName) {
  const captionUrl = `https://drive.google.com/u/1/video/captions/edit?id=${videoId}`;
  console.log(`\n▶ ${dayName} → ${captionUrl}`);

  await page.goto(captionUrl, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  // Klikni "Add new caption tracks"
  const addBtn = page.locator('text=Add new caption tracks').first();
  await addBtn.waitFor({ timeout: 10000 });
  await addBtn.click();
  await page.waitForTimeout(1000);

  // Upload file input
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles(srtPath);
  await page.waitForTimeout(1500);

  // Postavi jezik na Croatian
  const langSelect = page.locator('select, [role="listbox"]').first();
  if (await langSelect.isVisible()) {
    await langSelect.selectOption({ label: /croatian/i });
    await page.waitForTimeout(500);
  } else {
    // Pokušaj dropdown
    const langField = page.locator('text=English').first();
    if (await langField.isVisible()) {
      await langField.click();
      await page.waitForTimeout(500);
      await page.locator('text=Croatian').first().click();
      await page.waitForTimeout(500);
    }
  }

  // Klikni Upload
  const uploadBtn = page.locator('button:has-text("Upload"), [aria-label="Upload"]').first();
  await uploadBtn.click();
  await page.waitForTimeout(3000);

  // Provjeri uspjeh
  const success = page.locator('text=Croatian, text=Track added, text=1 track');
  const isOk = await success.count() > 0;
  console.log(`  ${isOk ? '✓ Dodano!' : '⚠ Provjeri ručno'}`);
}

(async () => {
  if (!fs.existsSync(TMP)) fs.mkdirSync(TMP, { recursive: true });

  const context = await chromium.launchPersistentContext(BRAVE_PROFILE, {
    executablePath: BRAVE_PATH,
    headless: false,
    args: ['--no-first-run', '--no-default-browser-check'],
    slowMo: 300,
  });

  const page = await context.newPage();

  // 1. Provjeri prijavu
  await page.goto('https://drive.google.com', { waitUntil: 'networkidle' });
  if (page.url().includes('accounts.google.com')) {
    console.error('❌ Nisi prijavljen u Google! Prijavi se u Brave pa ponovi.');
    await context.close();
    process.exit(1);
  }
  console.log('✓ Prijavljen u Google Drive\n');

  // 2. Preuzmi SRT datoteke
  console.log('Preuzimam SRT datoteke s Drive-a...');
  for (const pair of PAIRS) {
    pair.localSrt = path.join(TMP, pair.srtName);
    if (!fs.existsSync(pair.localSrt)) {
      await downloadSrt(page, pair.srtId, pair.localSrt);
    } else {
      console.log(`  ✓ Već postoji: ${pair.srtName}`);
    }
  }

  // 3. Dodaj titlove na svaki video
  console.log('\nDodajem titlove...');
  for (const pair of PAIRS) {
    await addCaption(page, pair.videoId, pair.localSrt, pair.day);
  }

  console.log('\n🎉 Gotovo! Provjeri svaki video — trebao bi imati CC gumb s "Croatian".');
  await page.waitForTimeout(5000);
  await context.close();
})();
