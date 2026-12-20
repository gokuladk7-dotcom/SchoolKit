# SchoolKit

Keep class totals, daily attendance and school meal registers offline in English or Malayalam. Designed for staff at Indian schools, including Kerala government and aided schools.

**Early preview · MIT · Single-user · Local SQLite**

![SchoolKit with fictional data](docs/preview.png)

## Install and run

Install 64-bit Python 3.12 with Python on PATH and use a current browser such as Edge. Target platforms are Windows 10 and 11. Download and extract the source ZIP or use PowerShell.

```powershell
git clone https://github.com/gokuladk7-dotcom/SchoolKit.git
cd SchoolKit
python app.py
```

No pip packages are needed. On Windows you can also double-click Start.cmd. Keep the terminal open. If no browser opens, visit http://127.0.0.1:8741/ on the same computer. Press Ctrl+C in the terminal to stop. Run one copy at a time.

Data stays in `%LOCALAPPDATA%\SchoolKit` on Windows or `~/.local/share/SchoolKit` elsewhere. Local files are unencrypted. Use a trusted account. Back up before updating.

## First steps

1. Open **Classes**. Choose LKG, UKG or Standard 1–12. Enter a division such as A, then boys and girls counts. Save a division again to update it. Overview shows division, grade and school totals.
2. Under **Settings**, choose the weekdays for noon meals, milk, eggs and bananas. These are reminders. Record actual servings even if plans change.
3. Select the date in **Daily register**. Enter boys and girls present and portions of each item. A child's presence counts once for each item. Each item's count must fit attendance. Save before leaving the screen. Reopen the date to correct it. Enrollment is frozen in each saved day, so later class changes only affect new registers.
4. In **Reports**, choose the date and Daily, Monthly or Annual. Only recorded days contribute. A pupil present on three dates counts as three student-days. Class days sum across divisions. Use Excel for XLSX or Print / Save PDF with A4 paper. Switch to Malayalam in the top bar. Some errors and system dialogs remain in English.
5. Create a new June–May year in Settings using the starting year. Set up its divisions separately. Select any year from the top menu.
6. Choose **Back up** regularly and store the JSON securely on another device. Restore replaces all years after validation. Save the current backup first. Check totals after recovery.

The database stores aggregate counts only. Do not enter names or identifiers. This preview limits the serialized register to 5 MB, with up to 9,999 pupils per sex per division. No multi-user synchronization, official forms certification or individual attendance tracking. Verify figures against school records before official use.

## Maintenance

[Developer guide](docs/development.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Roadmap](ROADMAP.md) · [Changes](CHANGELOG.md) · [License](LICENSE)
