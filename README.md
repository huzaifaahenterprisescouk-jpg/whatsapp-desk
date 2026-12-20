> **Update:** ERP items now carry **Tax %, Tax value and Total incl. tax** (Company report). ERP invoices come in whether billed or not (Bill status "done/submitted" = Billed in ERP, otherwise Non billed). Each ERP company's letterhead ("ERP: ...") is assigned automatically to the customers read from that company. The DC items card has **ERP bill** / **ERP DC** buttons that open the ERP's own printout of the invoice. Settings → Team → a member → **Choose sections** sets which menu sections that member sees.

> **ERP link (new): Integrations → "Connect your ERP (web login)".** Type the ERP address, user and password, press *Save & test connection*. From that one login the desk can: **Track invoices as DCs** (adds the DC items source), **Read quotations** (Quotations → *ERP quotations*: search, open the ERP's own PDF with its letterhead, and **e-mail it from the desk**; re-read automatically every 30 minutes), and **Import letterheads & logos** (each ERP company's name, address, NTN, GST, phone, bank lines and logo become a desk letterhead named "ERP: ..." and a quotation company). Nothing is installed or changed in the ERP; it is only read. Two ERP companies with the same name are told apart by their code, e.g. "A.H. Enterprises (MRE-2)". Quotation-company logos must be JPEG; PNG logos are used on the bill / DC letterhead only. Company details need an ERP administrator login; other users give the company name and logo only.

# WhatsApp Desk

**Drag mail attachments out (new)** - open a mail and drag an attachment card (PDF, Excel, picture...) onto the desktop, a folder, Outlook, WhatsApp Desktop or any program that accepts dropped files: the real file, with its own name, is created there. Works in Chrome and Edge (Firefox cannot do this).

**ERP customers <-> desk companies (new)** - DC items sync -> the table at the top (shown once an ERP login source exists). Every customer found in the ERP is tied to a desk company (order-tracking sheet) **automatically by name** ("Bank Alfalah Ltd" = sheet "Bank Alfalah"); choose another company, or "Don't track", in the drop-down to change it. Tied customers need no per-sheet setup: their invoices are that company's DCs in Company report (Pending dispatch until the company's order-tracking sheet gives the CN, dispatch date and parcels). A customer with no desk company appears as a company of its own and moves to the sheet by itself once a matching one exists. The ERP login also works for a user without the Excel permission (items are then read from each invoice page).

**ERP login source for DC items sync (new) - nothing to install or change in the ERP.** DC items sync -> Add source -> Type **ERP login (invoices + items)**: ERP address (the one you open in the browser), an ERP user name + password, how many days back. The desk signs in like you do and only reads: the **Invoices list** (DC / invoice no, PO no, P.R / REQ no, branch code, date, address, type, customer - found by the column headings; an invoice with no DC column uses its invoice no as the DC no) and the ERP's **Excel download** (item lines of every invoice, customer phone). Then Order tracking -> company sheet -> Columns -> **DC items sync is the master list** -> choose this source and the customer name as written in the ERP: every invoice becomes a DC in **Company report** (DC no, PO, P.R, branch code, DC date, address, customer, phone, **Type**, and **its items**) showing **Pending dispatch**; the **CN, courier, dispatch date, parcels and status always come from the company's order-tracking sheet** (matched by DC no / PO / P.R) and replace the pending line. Invoices without items listed show "(items not listed)".


**v1234 - WhatsApp inbox: ZIP download, zoom viewer, fewer missing pictures**
- Selecting several photos/files and pressing Download now gives **one ZIP** (no "Save as" window per file). One photo still downloads directly. Limit 600 MB / 300 files per zip; only chats you can see are included.
- **Photo viewer**: zoom with the mouse wheel / + / - keys / buttons / double-click / pinch on a phone, drag to move when zoomed, rotate (R), reset (0), thumbnail strip along the bottom, Esc first resets the zoom, then closes.
- **Missing pictures**: WhatsApp sends an invisible "album" header before multi-photo messages - it showed as "[unsupported received]" / "not supported here". These are now hidden. Failed downloads are retried (Cloud API 4x, linked number 3x) and the real reason is shown in the message. Video notes, live locations, contact cards and polls now show properly.

**Order tracking -> Columns -> "DC items sync is the master list"** (per company sheet or old sheet): every DC found in DC items sync (for that company, or one chosen source, or `*` = every company of it) becomes an order with its DC no, PO no, P.R no, branch, address and date, even before the company sheet has a row for it ("from DC items" in the list). The sheet adds CN, courier, status and the rest by DC no; when the sheet gets the row, it replaces the DC-items copy. The page shows how many DCs were found, how many are in the sheet and how many are new. Uploaded sheets re-read themselves when DC items sync reads something new.

**Order tracking: DC-only sheets, pick-the-column copy, old sheets, faster page**
- A sheet that has only a **DC no** (no PO / P.R / CN / Order ID column) now imports. Columns -> Copy from another file -> "Fill what this sheet is missing": for each missing item (PO, P.R, CN, status, received by, ...) choose which column of the other file fills it (Automatic = found by heading, Don't copy = skip). Only empty cells are filled.
- Any order sheet or old sheet, **linked or uploaded by hand**, can be the file to copy from. Hand-uploaded files are now kept on the server (data/files), so Columns opens without choosing the file again, "Read again" works, and a sheet that copies from another file re-reads itself when that file changes.
- **Old sheets**: each company card has "Old sheets of <company>" -> Add old sheet (one or many Excel files at once, or a link). Each has its own Columns, link/file and Replace/Read again/Remove. Re-reading the main sheet never wipes old sheets. An order in two files (same DC no / PO) is kept once, main sheet first. Old-sheet orders are searchable by customers; their status is changed in the app only (never written into the main Excel file).
- **Faster**: the Order tracking page loads only the rows shown (search/company/added filters run on the server, 200 rows at a time; about 5 KB instead of 250 KB per visit), Excel tabs are parsed once and cached, and the Columns screen no longer re-uploads or fully rebuilds the sheet on every click.

**Order tracking -> Columns -> "Copy from another file"**: lets one order sheet borrow what it is missing from another file. The other file can be a file attached in **DC items sync**, or **another order sheet** that has a link (for example your *working* sheet and the *MIS* sheet that share the DC no). Choose the file, the **tab**, and which column is the DC no / PO no / P.R no / branch / address (or leave them on Automatic). Each order is matched to a row by its DC no, else its PO no, else its P.R no. Only **empty** cells are filled, nothing typed in the sheet is overwritten: the DC no, branch and address, and (with *Fill empty fields automatically*) the CN, courier, status, received-by, customer, phone, dates, parcels and notes taken from the same kind of column of that tab. Tick any **other columns** to add them to every matching order as details. The *Check* bar shows how many orders were found. When the other file changes, the orders are read again by themselves. Save, then press *Read now* once.


One WhatsApp Business number, a small team, and automatic routing by organization.

* A customer messages your number and gets a tap-to-choose menu.
* If they say which organization they are from ("I'm from Hilton"), the chat goes to the person who handles that organization (main person, then backup, then the least busy member).
* Customers can send an Order ID (or just ask "track my order") and the bot answers from your Excel sheet.
* Your team answers from a shared inbox with live updates, hand-over, and resolve/reopen.

Runs on **Node.js 20 or newer**. The desk itself needs no packages. Three small ones (`npm install`) are used only for linking your phone number with a QR code, and **ffmpeg** turns recorded voice messages into WhatsApp voice notes. The Docker image installs all of them for you.

## Cheque details (new section)
**Cheque details** (menu, administrator): every cheque / payment-advice mail is recognised (words in the subject, label or attachment name such as "cheque", "payment advice", or a PDF named Payment_Advice... / PAY123456), its attached advice PDF is read by the app itself (no extra program needed; layouts it does not know are read by the AI when connected) and the details are kept: cheque no., voucher no., cheque date, company that pays, vendor, A/c title, every invoice line (account, invoice no., invoice date, amount), the total and the "collect between ... pm" time. New mail is added as it arrives; **Read all previous mail** collects the old ones (attachments missing on the server are fetched again from Gmail). Search by anything in one box (cheque no., invoice no., amount, date like "oct 2026", company, voucher, note; also `>20000`, `<5000`, `1000..9000`), filter by company / status / cheque date, see the **total amount** of what is shown, print the list or a single advice, export to Excel (CSV), add a note and mark a cheque as collected. A cheque found twice (same number and company) is kept once.

## Wallpapers (Appearance)
**Appearance -> Wallpapers**: 12 picture themes like Gmail's (Mountains, Beach sunset, Desert dunes, Pine forest, City lights, Aurora, Blossom, Space, Waves, Lake, Autumn, Night lights). They are drawn inside the app (nothing to download or host), sit behind the whole app with frosted panels, and are saved per person like the other looks. Light pictures keep dark text, dark pictures switch to light text. Your own picture (+ Upload) still works.

## Mail opens instantly
Second step: the conversation now arrives as plain readable text only (small and fast). The formatted (HTML) body of each message that is open (the newest and the unread ones) is fetched separately and swapped in a moment later; a message you expand later loads its formatted body when you click it. Before, every message of a long conversation was sent in full at once - each reply carries the whole quoted chain and the signature pictures, so 11 mails could be several MB.

Opening a conversation no longer waits for Gmail. Before, a mail whose original HTML was missing was fetched again from Gmail one message at a time BEFORE the screen was drawn (11 mails with big scans = minutes of "Loading..."). Now the conversation appears at once with what the desk already has, the missing HTML is fetched in the background (one connection per conversation, a failed attempt is not repeated for 10 minutes) and shows up by itself a few seconds later, without disturbing a reply you are writing.

## Social posting: several post times a day
**Social posting -> Platforms & automation -> Daily auto-posting -> Post times**: add as many times as you like, each with the number of products it posts (1-5), e.g. 10:00 -> 1, 14:00 -> 2, 20:00 -> 1. Every time uses the same ticked platforms and, if ticked, the viral video autopilot. A time that was missed because the desk was off for more than 6 hours is skipped, not posted late. An old single "around hour / products per day" setting is shown as one post time.

## Social posting: Trending videos (automatic)
**Social posting -> Trending videos**: choose your **country and city once**, tick the platforms, upload ONE audio track and switch it on. Every day, at your post times, the desk reads what is trending in your country (Google Trends, free), asks Claude / Gemini for a short script (one AI call per video; "videos per day" caps it so a free AI limit is not used up, and if the AI says the limit is reached it waits 3 hours), makes a vertical 720x1280 video with ffmpeg (colour scenes, big text, your city, the same audio in every video) and posts it to every connected platform. Needs: ffmpeg on the server, an AI key (Settings -> AI assistant), the shop connection (the video goes through your shop like other posts; one product is used only as the carrier). Not possible: copying the trending SOUNDS of TikTok / Instagram (platforms do not give them out and they are copyrighted), so use your own or royalty-free music. Google Trends is per country; the city is used to write the text for local people.

## Social posting: Anime series (automatic)
**Social posting -> Anime series**: the AI creates an ORIGINAL anime series (cast, world, never existing characters) and writes one episode a day that continues the story and works one of your shop products in naturally (the least recently promoted in-stock product is chosen; only facts from the product data are used). The episode is a ~29 second vertical "motion comic": anime pictures made with Gemini image generation (needs a Gemini key; without it title cards are used), slow camera moves, subtitles, the same audio track, and a product end card. It is made once a day (default 06:00) and each platform is posted at its own time. Starting times follow commonly published evening-engagement patterns (Facebook 19:00, Instagram 20:00, TikTok 21:00, YouTube 17:00, Snapchat 22:00...), change them or press "Suggest times for my country". Platforms that are not connected are marked **copy & paste** with their time: copy the caption, download the video, post it, press "Mark as posted". Character looks stay similar because the same written description is sent with every picture, but image models can still vary a little. Needs ffmpeg and an AI key.

## Social posting: free daily allowance (Trending videos + Anime series)
Both tabs share one **free daily allowance** (box at the top of each tab): AI text calls per day (default 25) and AI pictures per day (default 6). Every call is counted; when the number is reached, or the AI answers "quota / limit", the desk stops using the AI, waits for the reset (Google resets free quotas at midnight Pacific time) and continues by itself. Anime scenes without a picture become title cards instead of failing. "Free mode" uses Gemini's free tier whenever a Gemini key is set. The default numbers are cautious guesses: check your real free limits in Google AI Studio and edit them. Claude (Anthropic) has no free tier: use a Gemini key for zero cost.

## Anime series: Claude draws the scenes
In **Anime series -> Pictures** choose *Claude draws the scenes*: Claude writes each scene as an SVG vector drawing (one Claude call per scene, 6 per episode, counted in the daily allowance), the server turns it into a picture (needs `rsvg-convert` from librsvg2-bin, or an ffmpeg with SVG support) and ffmpeg adds camera moves, subtitles and audio. Needs a Claude key under Settings -> AI assistant. Claude cannot make photo-style pictures: the look is clean flat vector anime art, simpler than Gemini image generation. Claude has no free tier, so these calls use your Claude credit.

## Anime series: animated characters (puppet engine)
In **Anime series -> Pictures** choose *Animated characters*. Each character is drawn ONCE as a rig (hair, body, head, open/closed eyes, closed/open mouth: one AI call per character, saved with the series), and every video frame is composed with moving parts: breathing, swaying, blinking, a bounce on each line, the mouth moving while that character speaks, sliding in from the sides, a slow camera move on the background (painted by Claude, one call per scene, counted in the daily allowance). Frames are drawn by `rsvg-convert` (package librsvg2-bin) and joined by ffmpeg, about 20-60 seconds per episode. This is 2D puppet animation like a simple web cartoon, not studio animation; the mouth moves while the line is on screen (no voice yet). Rig drawing works best with a Claude key.

## Anime series: voices, GitHub tools, your own video generator
* **Voices (open source):** tick *Characters speak with a voice*. Install `espeak-ng` (github.com/espeak-ng/espeak-ng, `apt install espeak-ng`, robotic) or Piper (natural; fill in the program and the .onnx voice file). Each line is spoken, the scene lasts as long as the line, the characters' mouths follow the loudness of the voice, and the music goes quieter under the voices. Each character gets a different pitch with eSpeak; with Piper all use the one voice file.
* **GitHub tools:** paste a public GitHub link; the AI reads the README and tells you what it can do for the desk, what it needs and the install steps for the admin. Nothing from a repo is downloaded or run by the desk.
* **My own video generator:** open-source video models need a GPU, so run one on your own GPU server or a hosted API and enter its address. The desk sends `POST {prompt, seconds, aspect:"9:16"}` (with `Authorization: Bearer <key>`) for every scene and expects an MP4 back (or JSON `{"url":"..."}`). A scene that fails becomes a title card.

## Social posting: PKR price and all tags
Every product post (all platforms, the editor, scheduled and the viral auto-posts) now carries a **💰 Price: PKR …** line right under the first line of the description (a price range for products with options; a shop in another currency is converted with the rate set in Store). Every trending hashtag and every keyword is **selected by default** for each platform you tick: the hashtags are added to the post text (tap one to remove it), and all keywords are sent as the platform's tags. Platform limits are respected where the platform enforces them: Instagram 30, Pinterest 20, YouTube 15 hashtags; WhatsApp posts use no hashtags.

## v1233: WhatsApp Status / Channel / chats show the picture or video
- **Why the Status had no picture:** only JPG/PNG pictures were attached; shops mostly serve WebP, so the picture was dropped and a text-only Status went out. WebP / GIF / AVIF pictures are now converted to JPEG (needs ffmpeg on the server, which the Docker image has).
- **Automatic posts** send a **slideshow video** (9:16, 3 s a picture, made on the server with ffmpeg) of the product pictures with the full SEO text as the description. Untick it under Daily auto-posting → "WhatsApp Status / Channel: send a slideshow video" to send pictures one by one.
- **Viral videos**: a generated video (Veo) is sent as the video itself with the SEO description; the slideshow engine sends the same slideshow. Chats / groups get the same video or picture.
- If a picture or video cannot be attached, the history line now says why instead of silently sending text only.

## v1232: video limit
- **Daily auto-posting**: the normal posts now go out at EVERY post time (the number of products of that time; 0 = no normal post). The viral video is made only at the post times ticked 🎬 (if none is ticked: the first times of the day) and never more than **Videos per day** (default 2). Before, switching the viral autopilot on replaced the normal posts.

## v1231: Social posting
- **Daily auto-posting**: ticking Facebook / Instagram shows "where to post" (Post / Reel / Story) and an optional first comment, the same as the manual post screen. Saved and used by the daily posts and by the viral video autopilot.
- **Claude or Gemini** can write the hook + caption (choose under "Which AI writes it") and, with Veo, the video prompt. Each has its own API key box (Claude keys are paid per use and separate from a claude.ai plan; Gemini has a free tier for text). Claude cannot make video itself; Veo (Gemini API, paid) or the shop's slideshow does.
- **Audience country + interest** (auto-posting and the Flow prompts): the AI writes posts and trending video prompts for that country and niche.
- **Flow AI prompts**: new "Trending prompts for a country & interest" row: Write with Built-in template / Claude / Gemini, Country, Interest. AI prompts are shown first, the template prompts follow.

## v1229: fixes on the merged build
- **Cheque details for a team member**: the menu entry was hidden from every non-administrator even after access was given. Fixed. Access is now also a tick box on **Team -> (person) -> Settings -> Cheque details** (plus "Companies & edit..."), and the person's menu appears / disappears by itself, without signing in again.
- **Auto mail card**: any click inside it was read as a click on its own side menu, so the panels hid themselves and edits seemed to close the section. Fixed.
- **Company report columns**: a sheet column is now known by its heading ignoring capitals / spaces / punctuation, so "BRANCH LOCATION/ ADDRESS" no longer shows twice and DCs from sheets that spell it differently fill the same column. Branch code and address are only copied into real branch-code / address columns (not "Customer address", "Billing address" or the branch name).
- **Repeated rows in a sheet**: the same entry twice in an attached sheet (same DC / PO / P.R / CN, or a row identical in every column) is now ONE order in Company report, DC files and all counts. The first row is kept, empty cells are filled from the copy, and the sync message says how many were merged. Applies at the next sync of each sheet.
- This build = v1228 MERGED (Store, Social posting, order messages) + the AUTOMAIL-fixed changes (new Auto mail screen, Cheque access control, DC items sync as master for branch / address).

## v1224 merged with v101
v101 and v1224 are now one build. Brought in from v101: the **Store**, **Social posting** and **Product analytics** menu entries (Store icon included), the stronger WooCommerce connection (Basic / query-key and pretty / rest_route fallback, clear firewall and login-page messages), and the **order messages to customers** (processing / on hold / completed / cancelled / refunded / failed / tracking) that wait for the administrator to approve them in Store, with the outbox routes and `bot.autoSendText`. Everything in v1224 stays: Auto mail (per team member, sender rules, ready-made dispatch answers, keywords, AI number finding), DC items sync, mail folders and drag and drop, order tracking and PO follow-up. Both WhatsApp connections (linked phone or official Cloud API, and the separate Posting number) and the AI bot that answers customers on WhatsApp were already identical in both builds and are unchanged.

## v1224: Auto mail per team member
**Settings -> Auto mail -> "Auto reply per team member"**: tick *Control auto reply per team member*, then for every person (administrator included) set **Allowed**, **Switch ON** and the **companies** they answer for. A mail is answered only by the person its company is assigned to (Organizations page: main, then backup), only if they are allowed and their switch is ON, and the reply uses **only the order data of their companies** (a PO of another company is ignored). Empty companies = a team member answers all companies assigned to them, the administrator answers every company; pick companies to narrow it (e.g. give the administrator only some companies). If the assigned person has it OFF, nobody else answers it. Each person can turn their own switch ON / OFF and approve their own drafts in **Mail -> My auto reply**; the administrator can flip any switch in the table. Replies are sent in the name of that person. Untick the master option to keep the old one-setting-for-everybody behaviour (default after update).

**Auto mail -> "Let the AI read the mail and find the PO / P.R / DC / CN numbers"** (on by default, needs the AI key): the AI picks the reference numbers out of the mail in any wording; only numbers that really appear in the mail are kept; each is looked up in the order sheets (of the sender's company / rule companies / the person's companies) and the reply is written from the orders found. The normal number search still runs too. The Test tab lists the numbers the AI found.

**Auto mail -> "Which mails count as a status question"**: add your own keywords / phrases (comma or new line), keep or drop the built-in words, optionally let the AI decide when no keyword matches, or choose **Track every mail** (every non-automatic mail that names an order number is answered). The Test tab shows which keyword matched.

**Auto mail -> WhatsApp follow-up -> "Ready-made answers for the dispatch person"**: write a question and numbered answers (e.g. 1 Waiting for stock, 2 Under packing) each with the reply for the customer (placeholders {order} {po} {dc} {company} {date} {name}; tick "must also type a date" when needed). The pending-dispatch WhatsApp lists them; the dispatch person just types the number (or `1 tomorrow`) and the customer is mailed that reply - exactly as written, or polished by the AI (your choice). Free-text answers still work. The follow-ups table shows the reason.

**Auto mail -> "Mail from an address or domain -> these companies"**: add rules like `ali@bank.com` or `bank.com` (covers all addresses of that domain) and select the companies whose order sheets the AI may use for mail from there. Works even if the sender is not registered under Organizations; an exact address wins over a domain; as many rules / domains / companies as needed. The Test tab shows which rule matched.

## v117: Address sheet (second file) for the Address slip
**DC items sync -> Attach address sheet**: upload (or link) an Excel / CSV file with one row per branch (*Branch Code, Branch Name, Region, City, Branch complete Address ...*). When the **branch code of a DC matches**, the Address slip (and Print bill / Print DC) takes the branch name, region, city, unit and address from this sheet; its row wins over the address written in the DC sheet. A code with no match keeps what the DC sheet has. Also fixed: an address column headed *Branch complete Address* (or any heading containing "address") is now recognised in a branch list. Press **Read all now** once after updating.

**Save to Excel** (blue button on the Address slip window): edits are kept in the app by *Save changes* as before; *Save to Excel* additionally writes the corrected address, name, region, city, unit, person and contact into that branch's row of the original file (found by branch code in the Address sheet or branch-list tab) and asks first. Nothing is written until the button is pressed. An uploaded file is changed on the server: use **Download file** on its source card to get the updated copy; a file path is changed in place; a OneDrive / SharePoint link needs the Microsoft sign-in.

## v116: dragging a mail onto a label moves it out of the Inbox from any list; print panel has Fit to page / Actual size

## v115: PDF print fits any paper, Double-sided tick
Printing a PDF from the viewer no longer breaks when paper size, direction or other settings are changed in the print window: each sheet now fills exactly one page of the chosen paper (before, an A4 file on A5 landscape was cropped and split into extra pages). A small panel before the print window has **Pages** and a **Double-sided** tick (long / short edge); the Address slip panel has the same tick (sent to the printer when printing straight through the app).

## v108: printer list and direct printing in the installed Windows app
With `printbridge-main.js` (see the installer script) the slip print panel shows the Windows printers and can print straight to the chosen one, with no old Windows print window. In a normal browser nothing changes.

## v107: Address slip print panel lays the slips out on the real sheet
The slip **Print** panel now works on the sheet the printer really holds (A4 by default), so nothing is cut off or pushed to a second page: **Quick layout** (1 slip at A5 size on an A4 sheet, 2 slips on one A4 sheet to cut in half, 1 slip filling the sheet, A5 paper), **sheet size and direction**, **slips per sheet** (1 / 2 / 4), **copies**, **slip size** (fit, A5, A6, actual, custom %), **turn the slip** (none, automatic, 90° right / left), **position**, **safe margin** and **cut lines**, with a live preview of the sheet. The printer is still chosen in the browser / system print window (turn **Two-sided** off there).

## v106: print settings panel on the Address slip
The green **Print** button of an Address slip (single and Bulk print) first opens a Chrome-style panel inside the window: **paper size** (A3, A4, A5, A6, B5, Letter, Legal), **layout**, **copies of each slip**, **margins**, **scale** (as designed, fit to the page, custom %) with a small preview. Choices are remembered. Then the browser / system print window opens for the printer. The panel is drawn by the page itself, so it also works in an installed or wrapped app.

## v105: print area per slip tab
In **DC items sync -> Edit -> Address slip format**, every slip tab has a **Print area** box (for example `A1:H22`). Only that part of the sheet is drawn and printed, so notes, PCS columns or sample numbers placed outside the label are left out. Empty = automatic. Press Save, then Read all now.

## v103: every tab has its own Address slip format
A sheet can now hold several slip layouts (SLIP, CUSTOM, "WITH BC" ...), each laid out differently. The desk reads the **look** of the slip tab (column widths, row heights, merged cells, borders, fonts, the QR picture) and prints the Address slip in that format, filled with the DC's data (branch address, branch name, contact, branch code, DC no ...).
- **Which format a DC uses:** the slip format chosen for the tab the DC comes from, else a slip tab that lists this DC, else the sheet's default slip tab, else the tab named SLIP / LABEL, else the first one. Sheets with no slip tab keep the built-in layout.
- **DC items sync -> Edit -> Address slip format:** shows the slip tabs found, a preview (blue boxes = filled from the DC), the default slip tab, the slip format of each item tab, and a list "which cell is filled with what" to correct any cell. Type a tab name in "Tabs that hold an address slip" if one was not found by itself. After Save the sheet is read again.
- Single print and **Bulk print** both use it (DCs of different sheets can be mixed in one bulk print). Edits on the slip are still saved in the app per DC; the Excel file is never changed.

## v102: branch list read from the sheet's lookup tab, and Bulk print

* **The Address slip now shows everything the Excel slip shows.** In your sheet the *WITH BC* slip is filled by `VLOOKUP` from another tab (one row per branch code: branch name, region, city, unit, address). That tab has no item column, so the desk used to skip it ("No heading row with an item column was found") and the slip printed those boxes blank. Now **every tab without an item table is also read as a branch list** (a *Branch Code* column plus at least one of *Branch Name / Region / City / Branch Unit / Address*) and, when it is laid out like the slip itself (labels *BRANCH NAME:*, *REGION/CITY:* ... with a *DC NO.* and *Branch Code*), as a slip tab. Each DC finds its row by its **branch code** (the cost code on the DC row), so any DC works, not only the one typed in the Excel slip. The DC's own sheet values still win; the branch list only fills what is blank. Works the same for **Print bill / Print DC** (address, branch facts).
* **DC items sync → What was found in each tab** shows such tabs as *Branch list (address slip)* with the number of branches. If your list uses other headings, type them under *Advanced*: the new **Branch code heading** box, plus the address-slip heading boxes (branch name, region, city, unit, address).
* Branch codes keep their zero-padding like in Excel (a cell formatted `0000` reads *0035*, not *35*).
* Every source is read again once after this update (press **Read all now** to do it at once).
* **Address slip items**: the item box lists only box files, cash binding rolls and ribbons, with their **TOTAL QTY**; other items are left off the label (change the words in `SLIP_ITEMS`, `public/dcfile.js`). The **PDF / Excel / Print** item export now shows the **total quantity** in the TOTAL row (DENO column).
* **Bulk print** (Company report, button next to *Columns*): paste DC numbers (a column copied from Excel, or separated by spaces / commas), choose **Bill / DC / Address slip**, press **Print N**. You see how many were found and which numbers were not found before printing. Every DC starts on a new page, long DCs keep their headings and footer on every page, and each company prints on its own letterhead; the printout is built with the same code as the single buttons. If DCs are ticked in Company report, **Bulk print** opens with their numbers already filled in. Edits made on the address slips in a bulk printout are for that printout only (use the single *Address slip* button to save a correction for a DC). Server: `POST /api/pofollow/bulk`.

## v101: Address slip (carton label) in Company report

* Open any DC in **Company report**: next to **Print bill** and **Print DC** there is a new **Address slip** button. It opens the carton label (M/S company, branch address, branch name, region / city, branch unit, name, contact, city code, **QR code of the DC no**, items with quantity, **Branch Code** and **DC NO.**) with the DC number already typed in, and opens the print window. It is drawn exactly like the *WITH BC* sheet (same boxes, lines and proportions) and prints on A5 landscape. **Every box can be edited** on the preview; **Save changes** keeps the corrections for that DC inside the app (`db.slipEdits`, shared with the team), **Reset to sheet** brings back the sheet values. The Excel file is never changed. Server: `GET / PUT /api/pofollow/slip`.
* **DC items sync** reads the slip facts from the same sheets (the DC sheet, a *WITH BC* tab, or any tab that lists the DC): columns headed *Branch Address / Address*, *Branch Name*, *Region / Zone*, *City / Station*, *Branch Unit*, *Contact Person / Name*, *Contact / Phone*, *Branch Code*. Other headings can be named under *Advanced: column names* of the source. Press **Read all now** once so existing sources are read again. Anything the sheet does not have is taken from the DC row itself; the city is also found from the address (Karachi, Lahore ...), and the city code (KHI, LHE ...) follows from it.
* Server: `GET /api/qr?text=` (QR image for the slip).

## v97: Daily report DC alerts first, each DC counted once, numbers open the filtered Company report

* The **DC alerts** section is the first section of the Daily report. **Pending past the limit** now counts every DC once (two people alerted about the same DCs no longer double it).
* Click that number, or a person's *Overdue DCs*, or a company's *Pending DCs*: Company report opens already filtered (company + Pending dispatch + DC date up to the limit).

## v96: parcels, alert mute / time, alert in the Daily report, Gmail colours

* **Edit DC → Parcels dispatched**: type how many parcels left. It is saved in the Excel sheet when the sheet has a *Parcels / No of parcels / Packages / Cartons / Boxes* column, otherwise in the app (and kept after every sync). Shown as the **Parcels** column of the DC list (Columns menu, PDF, Excel, Edit columns) and as **Parcels dispatched: N** (DCs that left) at the top of the Company report / Overview.
* **DC alert: Mute and Alert time** (every person who gets the alert, on the card and on the bar at the top of Company report): mute for 1 hour / 4 hours / until tomorrow 8:00 / until turned on; show *whenever overdue*, *again every N minutes / hours*, or *only at chosen times of the day*. Saved on the server per person. While muted the number on Company report stays, so nothing is hidden.
* **Daily report → DC alerts (pending dispatch)**: who is alerted (companies, days, on / paused, when it shows) and the overdue DCs per person and company, right now. Tick it in the Daily report sections (existing installs get it ticked once).
* **Mail editor**: the colour button is now Gmail's: one pop-up with **Background color** and **Text color** palettes.

## DC pending alerts (v95)

The administrator chooses who is warned about DCs that are **still Pending dispatch after N days**.

* **Settings → DC pending alerts → Add a person**: pick the person, tick the companies (or *All companies*) and the number of days (counted from the DC date / order date; 1 = anything older than today). *On* pauses an alert, *Remove* deletes it. Press **Save alerts**.
* That person gets an **alert card** (company by company, with the count and the oldest DC date), a **number on Company report** and a **desktop pop-up** (if notifications are turned on). It refreshes every 5 minutes, when the page is opened again, and after the administrator saves.
* **Clicking** a company (or *Show all*) opens **Company report already filtered**: that company + Pending dispatch + DC date up to the limit. Dispatched, self, cancelled and today's DCs are not counted; DCs without a date are left out.
* The person can open the companies the administrator gave them even when another person looks after those companies. Server: `GET /api/dcalerts` (own alert), `GET / PUT /api/dcalerts/config` (administrator). Stored in `db.dcAlerts`.

## PDF preview: exact selection, Chrome print, tidy header (v94)

* **Selecting text in a PDF** now follows the mouse by position (`public/pdfsel.js`). Dragging over blank paper no longer highlights everything above / below: only what you drag over is selected. Double-click = word, triple-click = line, **Ctrl+A** = the whole file, click on empty paper = clear.
* **Print** (printer button in the PDF preview) opens **Chrome's own print preview** (Destination / Pages / Copies / More settings), like Gmail, instead of the old Windows printer box. The sheet is the file's own size with no margins, so the printout is the file itself.
* The red file-type badge, file name and size on the preview header sit on one line, and the page counter (`Page 1 / 2`) no longer wraps.

## Daily report (new in this build)
This build is v84 with the **Daily report** from v81 added (see the *Daily report* section at the end).

## Company report: column filters, Edit columns, bulk Print (new)

* **Filter on every column heading.** Each heading has a small **▾** button, like Excel: sort A→Z / Z→A, search the values, tick the ones to keep, **OK**. A filled button means that column is filtered. The values offered are those left by the *other* column filters, and the filters work together with the search box, the top filters and the Pending / Dispatched / Self cards. **Clear column filters** (next to *Columns*) removes them all. The filter looks at the DCs that are loaded (the list says how many of how many); use the search to bring more in.
* **Edit columns** (appears in the bar when DCs are selected, next to *Bulk edit*). Choose any column of the sheet, **also columns that are still blank**, type a value and press **Add to all N**: it is put into every selected DC (tick *Only where the cell is blank* to keep existing values). The column then appears in a table with one box per DC, so each DC can also be typed by hand (**Enter** goes to the next DC; paste a column copied from Excel into the first box and it fills downwards). Courier, CN no, Dispatch date, Received by and Notes are offered too, with a different value per DC. **Save changes** writes the changed cells into each company's Excel sheet (same rules as the Edit button) and the app. A column that identifies the row (PO, P.R, Order ID) cannot be changed here. Server: `POST /api/dc/cells`.
* **Print / PDF / Excel** (same bar): one row per item of the selected DCs, laid out like the company item sheet: DENO, NAME OF ITEMS (+ item code), UNIT, PRICE, AMOUNT EXCL S.TAX, TAX %, TAX VALUE, TOTAL AMOUNT INCLS TAX, ITEM CODE, DC No#, INVOICE# (both yellow), Requisition, PONO, Deliver-To, COST CODE, PERSON, CONTACT, with a TOTAL row. The items and the invoice / address / person / contact come from the DC items sync (bill tab first, then the DC tab, then items typed in DC files). A DC with no items is listed with a note instead of being dropped. Excel has filter buttons on the heading; PDF is A4 landscape. Server: `POST /api/dc/items-export` (`format` = `xlsx`, `pdf` or `json` for the Print window).
* Fixed: the **Mark billed in ERP / Mark non billed** buttons in the bulk bar did nothing (a duplicate `class` attribute) and their text was hard to read on the dark bar.

## Company report: Search by item (new)

Next to the main search box there is a **Search by item…** box. Type an item name or item code and the list shows only the DCs that contain it.

* **Every word must be found** in the item name or code, in any order, and part of a word works: `stapler` and `stap` find *STAPLER 24/6*; `stapler 24/6` finds only the DCs with both.
* It looks in the same items the DC shows: the items read automatically (DC items sync: sheet, upload, ERP) and the items added by hand in DC files.
* It works **together with every other filter** (company, dates, pending / dispatched / self, billed) and with the main search box (e.g. a PO number + an item).
* A **Matching items** column appears while you search by item (item name × qty unit), so you see what matched without opening the DC. It also appears in **Print, PDF and Excel**, and the item is written in the report header.
* **Clear filters** clears it too. The same box is on the DC files page. One letter is ignored (type at least 2).
* Server: `GET /api/track/search`, `/api/dcs/page` and `/api/orders/export` accept `item=<words>`.

## DC items tracked automatically, and the ERP setting (new)

**DC items sync** (left menu, administrator) makes every DC fill in its own items. Nothing is typed, pasted or attached per DC any more.

* **Add source** and choose where the items of your DCs live:
  * **Sheet link**: a OneDrive / SharePoint / Google Sheets share link (or a file path on the server) to the Excel / CSV file that lists the items of all your DCs. **Every tab** of the workbook is read (the items are often not on the first tab). OneDrive / SharePoint links usually need the Microsoft sign-in (Order tracking page) once.
  * **Uploaded file**: upload the Excel / CSV file once. Needs no sign-in. Upload a newer copy any time.
  * **ERP list**: an address of your ERP that returns the item lines of all DCs (JSON or CSV, bearer token / user + password / your own header). If the lines are nested inside each DC record (Odoo `order_line`, ERPNext `items` ...) type where in *Item lines are inside each record at*.
  * **ERP lookup (per DC)**: an address with `{dc}` (or `{po}`, `{pr}`, `{branch}`, `{company}`) in it, e.g. `https://erp.example.com/api/dc/{dc}/items`. The desk calls it when a DC is opened, or for every DC without items with **Fetch for all DCs**.
* **One workbook feeds both prints.** A tab named after the DC (*FROM DC*, *DC LIST*) is used by **Print DC** (items, EXP codes, Deliver-To, PERSON, CONTACT, PO, REQ; no prices) and a tab named after the bill (*BILLS*, *INVOICE*) by **Print bill**. These tabs are always read, even when *Only read these tabs* lists others; the tab table shows what each tab is used for.
* **Map layout** (DC items sync → Letterheads → Edit → *Map layout…*): a paper preview of the Bill or the DC where you drag the title, company name, address, logo, NTN / GST lines, phone, date, the Invoice / DC / PO / REQ / Branch block, M/S name and address, contact lines, bank details, totals box, stamp and signature lines to where you want them (arrow keys nudge, Shift = 5 mm). The list on the right gives exact positions, a size % and a show / hide box. Bill and DC are set separately, per letterhead; the item table keeps its fixed place.
* The desk reads each source again every few minutes (you choose), so new DCs and new items appear by themselves. A file that has not changed is skipped.
* **How a row is understood**: by its headings (*Item / Description / Name of items*, *Qty / Quantity / DENO*, *Unit*, *Price*, *Item code*) and tied to its DC by the **DC no**, **PO no** or **P.R / Req no** on the row, or by the *DC # / PO # / REQ # / Branch-cost code* lines written above an invoice-style table (several invoices stacked in one tab are fine; a DC no written once above its rows applies to the rows below it). An item cell like `STAPLER 24/6` + new line + `10000401` is split into item and code. If a heading is not recognised, type its exact text under *Advanced*.
* **Company report**: a DC shows an *N items* tag; open the DC to see them, with *read automatically from <source> → <tab> · matched by DC no*. Set each item *Pending / Delivered / Short / Returned*: the status is kept when the sheet is read again.
* **Matching**: DC no first, then PO no, then P.R no (each can be switched off). *Company must agree* ignores a number that belongs to another company. The same items listed on several tabs (BILLS, WITH BC, OVERALL DATA ...) are shown once.
* The top of the page shows how many DCs have items and which number matched them (and how many of your DCs each number *would* match), and **Check one DC** explains why a DC shows no items.
* Items added by hand in **DC files** still work and win over the automatic ones for that DC.
* The items index is kept in `data/itemsync/` (about 12 MB for 6,800 DCs and 60,000 item rows).

## DC file & items, and Bulk add quotations (new)

* **Company report → open a DC → DC file & items.** Add the DC file (PDF, picture, Word, Excel; an Excel / CSV file is read for its items automatically). List the items of the DC (**Paste items from Excel**, **Add item**) and track each one: *Pending / Delivered / Short / Returned*, quantity received and a note. The customer / handler phone rows are folded under **Contacts**.
* **Quotations → Bulk add.** A sheet opens; copy the items in Excel (Description, Qty, Unit, Price, GST; a heading row is recognised) and paste into it. Press **Make quotation** and the quotation editor opens with every item filled in.

## DC files section (changed)

**DC files** (left menu) is now the place where a company is handed to a team member together with its sheet.

* **Administrator → Assign company**: type the company name, paste its **OneDrive / SharePoint / Google Sheets link or ERP export link** (Excel or CSV), and pick the team member who looks after it. The desk reads the sheet right away and then every few minutes. *Edit* changes the link or the person, *Sync* reads it again, the bin removes it.
* **Everyone**: the *Companies* box shows how many DCs each company has; below it is the same DC list as **Company report** (counts, filters, columns, expandable rows). A team member only sees the companies assigned to them.
* **Edit** on a DC changes it in the app **and writes it into the company's sheet** (status, courier, CN, dispatch date, received by, notes). Select several DCs for a bulk edit.

## Quotations (new)

**Quotations** (left menu, everyone on the team) makes a quotation on your own letterhead and sends the PDF by email or WhatsApp.

* **New quotation** opens a form that already has your letterhead, **today's date**, the next quotation number (`QT-2026-0001` ...), your default terms and the default GST. Fill in *Quote to*, add the items (description, qty, unit, unit price, GST %) and the totals are worked out as you type.
* **Everything can be changed.** Open the *Letterhead* part of the form to change the company name, address, extra lines (phone / UAN / NTN / email), form title, colour, the name under "Regards", the currency, the **logo** and the **signature / stamp** (any picture; it is converted for you). That changes only this quotation. Press *Use this letterhead for all new quotations* (or the **Letterhead** button on the page) to change it for the whole team. Old quotations keep their own copy.
* **Preview PDF** shows the finished form before you save. Long item lists continue on further pages.
* **Send** (after saving, or *Save & send*):
  * **Email**: the PDF is attached, the mail goes from the account set in *Reports → Email settings* (or your Gmail mailbox), and your own email signature is added.
  * **WhatsApp**: the PDF goes to the number you type (`923001234567`, or `0300 1234567`) as a file with a short message, and it appears in your WhatsApp inbox. Needs a connected WhatsApp (Settings → WhatsApp connection).
  * **Download / Open / Share**: save the PDF and send it any other way; on a phone, *Share* offers WhatsApp, Gmail and so on.
* The list shows every quotation (search by number or customer), whether it was sent and to whom, and has *Copy* (same quotation with today's date and a new number) and *Delete* (the person who made it, or an admin).
* The PDF is drawn by the app itself (no extra packages). It uses the standard PDF font, so English letters, numbers and common symbols print perfectly; Urdu / Arabic text is not supported in the PDF.
* First run: the letterhead is pre-filled from the A.H. Enterprises quotation form (logo, stamp, address, terms). Change it in *Letterhead*.

## 0. Use the number that is on your phone (no Meta account needed)
**Settings → WhatsApp connection → Show QR code.** On the phone: WhatsApp → *Linked devices* → *Link a device* → scan. (No QR? Choose *Use a code instead*, type your number, and enter the 8-letter code on the phone.) From then on the desk works like WhatsApp Web for that number, for the whole team:

* every customer message arrives in the inbox (bot / routing / order tracking work as before);
* the team can reply with **text, voice messages (microphone button), photos, videos and files** (paperclip button, paste or drag a file into the chat); customers' voice notes, pictures and files can be played / opened in the chat;
* messages you type on the phone itself show in the desk too (for chats the desk already has);
* **Settings → WhatsApp connection** also has: *Auto-reply bot* on/off (off = plain shared inbox), and *Decline WhatsApp calls with a message*.

Good to know:
* **Calls.** WhatsApp does not allow a linked number to start or answer calls from a computer. Incoming calls are written in the chat; use the **Call** (phone / dialer) and **WhatsApp** (opens the chat in WhatsApp) buttons to ring a customer. Real in-browser calling exists only in Meta's separate Cloud Calling API (requires Meta approval and a number registered with them).
* **Calling without the API:** WhatsApp Web now has voice and video calls (rolled out mid-2026). Next to every customer the desk shows a **Web call** button that opens that chat in WhatsApp Web (always in the same tab). Each team member signs in to WhatsApp Web once (Linked devices) and uses the call icon there. Calls ring on every device linked to the number, not only for the person handling the chat, and WhatsApp allows only a few linked devices (the desk uses one).
* A linked phone cannot send WhatsApp's tappable list menus, so the bot's menu is sent as a numbered text list (customers answer `1`, `2` ...).
* This uses an unofficial WhatsApp Web connection (the open-source Baileys library). Use it for normal customer service, do not bulk-message people, and keep the phone online now and then. Everything is stored in `data/wa-auth` (keep it private; deleting it unlinks the number). Unlinking also works from the phone (*Linked devices*).
* Running without Docker: run `npm install` once in the app folder, and install ffmpeg (`sudo apt install ffmpeg`).
* The official **Cloud API** (sections below) still works. With its keys in `.env`, **Settings → WhatsApp connection → "Use the official WhatsApp Cloud API"** switches between the two: ticked = Cloud API (tappable menus, calls from the desk), unticked = your linked phone (free, no templates). Only one is active at a time; the other is paused (the webhook is ignored while unticked, and the linked phone does not answer while ticked).

## WhatsApp links, in-desk voice calls and the API switch (new)

**Admin → WhatsApp links** (left menu)
* **Add link** → a name, a web-address ending (e.g. `sales` gives `https://your-desk/go/sales`), who handles it, and what to ask (name, phone, organization, PO / order number, message; each *Don't ask / Ask / Must fill in*). Copy the link, or press **QR** to download a QR code for print or a website.
* The customer opens it, fills in the details and WhatsApp opens with the message already written (it carries a short `Ref:` code). When the message arrives, the desk **connects the chat to the right person** and writes the details at the top of the chat:
  * *Handled by* a named person → always that person (if off duty: the organization's person, then the least busy member);
  * *Handled by "decide by the organization they type"* → the person who handles the organization the customer typed (main, then backup, then least busy).
* **Send people to**: *the desk number* (chat arrives in the inbox, normal), *the handler's own WhatsApp number* (Team → Phone; the chat happens on that person's phone, outside the desk), or any other WhatsApp number / `wa.me` link.
* On the same page set the **desk number** (filled automatically when a phone is linked; type it when you use the API) and the **public address** of the desk (the https address customers can open; needed for links and call links to work from a phone).

**The switch: "Use the official WhatsApp API"** (WhatsApp links page and Settings → WhatsApp connection)
* **Ticked** → everything runs on the official Cloud API (menus with buttons, calls on the customer's WhatsApp from the desk). Needs `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` in `.env`, otherwise the box stays disabled.
* **Unticked + "Make only the calls go through the API"** → chat, links, bot and voice messages stay on your linked number; only WhatsApp **calls** use the Cloud API. Meta requires the API number to be a **separate number** (a number on the Cloud API cannot also be linked like WhatsApp Web), so calls come from that number. Meta's limits apply: customer must allow calls (1 permission request/day, 2/week), up to 100 calls/day per customer, no business-initiated calls from US, Canada, Egypt, Vietnam or Nigeria numbers, and the API number needs a 2,000-contacts daily messaging limit. Subscribe the webhook to `calls` and `messages` in Meta.
* **Unticked** → everything runs on your own number linked to the desk (QR code, like WhatsApp Web): chat, voice messages, photos, files, the bot, the links above and the free **Voice call** below. The API is paused.

**Voice call inside the desk, no API.** WhatsApp does not allow a linked number to place or answer its *own* calls from a computer (only the paid Cloud API can). So the desk has its own browser-to-browser voice call:
1. In a chat press **Voice call**. The customer receives a *Tap to pick up call* message in WhatsApp (in the desk it shows as a button; on a linked phone WhatsApp can only show it as a tappable address; with the Cloud API it is a real button).
2. The customer's screen looks like a phone call: **Accept** (green) and **Decline** (red), then **Mute** and **End**. Accept connects at once if you were waiting; Decline tells you.
3. The same link opened later by the customer rings the person who handles that chat. Missed and finished calls are written in the chat.
* Needs https (or localhost) so browsers allow the microphone. On some mobile networks add a TURN server in `.env`: `TURN_URL`, `TURN_USER`, `TURN_PASS`.
* Voice only (no video). With the API box ticked, the existing **Call** button rings on the customer's own WhatsApp instead.

## With API or without API, and who gets new messages (new)

**Settings → WhatsApp connection** (administrator) now starts with a clear choice:

- **Without API** (your own number, linked like WhatsApp Web): free, no message limits, no templates, no 24-hour rule. Customers still get the same welcome message and menu (as a numbered list: they reply 1, 2 …).
- **With API** (official Meta Cloud API): tappable buttons and calling from the desk, but Meta's limits and fees apply. This option is greyed out until `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` are in `.env`.

Only one is active at a time. Switching is instant and keeps all chats.

**Without API, every new chat goes straight to the person who handles that customer's organization.** Under *Who gets new chats (without API)*:

- **Assign every new chat automatically** (on by default). The desk finds the customer's organization from their phone number in your order sheets (or from what they type, e.g. "I'm from Hilton"), and gives the chat to that organization's contact (or the backup when they are off duty). The chat appears in that person's **Mine** list from the first message. The customer still gets the welcome menu, and the bot can still answer order tracking; it steps aside as soon as a team member replies, from the desk or from the phone itself.
- **If the organization is not known** (the number is not in your order sheets), the customer gets your normal welcome menu and nobody is assigned yet. When they tap **Track my order**, **Talk to our team**, or type **call**, the bot first sends your prebuilt "tell us the name of your organization" message. Once they answer, the chat goes straight to that organization's person (main, then backup when off duty): *Talk to our team* connects them, *call* sends that person's number, *Track my order* assigns the person and keeps the order lookup working. If you prefer, choose a fixed person in Settings to receive unknown customers right away (they are still asked for their organization). An organization the desk does not know gets your "not found" message and the chat goes to the least busy person, so nothing is lost. A voice note or photo goes straight to the chat's owner.
- **Returning customers stay with their usual person** (on by default). Untick to decide again every time from the customer's organization.
- **Team members see only their own chats** (on by default). Each person sees just the chats assigned to them (no *Unassigned* / *All* tabs); the administrator sees everything and can move a chat to someone else, after which it disappears from the previous person's screen at once.
- **Send the welcome menu automatically**: untick for a plain shared inbox (chats are still assigned, nobody gets an automatic answer).

The assigned person does everything from the desk: text, voice notes, photos and files, links, the in-desk **Voice call** button, PO / P.R / CN lookups. (WhatsApp does not allow a linked number to ring or answer WhatsApp calls itself, so calls use the desk's browser voice call or the phone **Call** button.) Nothing changes when *With API* is selected: the shared inbox works as before.

## WhatsApp groups: the administrator assigns, the team member chats and calls (new)

Works **without the API** (your own linked number). Every group the number is in can be handled in the desk.

* **Admin → Groups** (left menu) lists every group your number is in. Next to each group, **Handled by** picks the team member who looks after it (or *Nobody* = only the administrator). *Refresh groups* reloads the list from the phone. A group also appears the moment someone writes in it. Messages show the sender's name and number.
* **The team member** sees only the groups assigned to them (in **Mine** and the **Groups** tab). In their groups they can **send messages, photos, files and voice notes** and press **Voice call**. Nothing else: no assigning, resolving, deleting, forwarding or AI helper (the server refuses these, not just the screen). A group that is not theirs is invisible to them. When the administrator moves a group to someone else, it disappears from the previous person's screen at once.
* **The administrator** can do everything in every group: read, chat, voice-call, assign / un-assign (also from the box at the top of a group chat), resolve / reopen and delete messages.
* The welcome bot **never** answers in a group, and *Resolve* does not post anything into the group. A new message reopens a resolved group.
* **Voice call in a group:** WhatsApp does not let a linked number start its own group call, so the desk posts its browser voice-call link in the group. The first member who opens it talks with the team member in the desk (one person at a time, voice only, same as the customer call described above).
* Messages you type on the phone itself in a group also show in the desk. Groups are never marked as read automatically (that would show blue ticks to everyone in the group).
* **Settings → WhatsApp connection → Bring WhatsApp groups into the desk** switches all of this on or off (on by default). With the official API selected, groups are paused (the API has no group chats).

## Hosting notes (Synology NAS / Railway) and "message arrives but nothing shows"

* **Run the desk in ONE place only.** A WhatsApp number can be linked to one copy of the desk at a time. If the same number is linked on Railway *and* on the NAS (or the app is started twice), they fight each other and messages arrive unreadable or not at all. Stop one of them, then press **Unlink**, delete the old entry in WhatsApp → Linked devices, and link again.
* **Docker installs the WhatsApp library when the image is built**, so `npm update` alone changes nothing. After replacing the files, rebuild: Synology `docker compose build --no-cache && docker compose up -d` (or Container Manager → Project → Build); Railway → redeploy.
* **Keep the data folder.** The link to your phone lives in `data/wa-auth`. On the NAS it is the `./data` volume (already in docker-compose.yml). On Railway add a **Volume** mounted at `/app/data`, otherwise every redeploy forgets the link and the chats.
* **“No matching sessions found” in Recent activity** means WhatsApp sent the message under its newer *LID* address and the library could not decrypt it. The 6.x library cannot do this reliably; this version uses Baileys 7 (release candidate), which supports LID. After rebuilding, Unlink, delete the old entry in WhatsApp → Linked devices, and link again (the old session cannot be reused).
* **Settings → WhatsApp connection → Recent activity** shows what happens to each incoming message (delivered, skipped and why, reply sent or failed).

## 1. Try it in 1 minute (no WhatsApp needed)

```
node server.js
```
Open http://localhost:3000 . Sign in with **username + password**: admin / `1234` (the `ADMIN_PIN` in `.env` is the first admin password), or a demo team member (sara / 1111, bilal / 2222, hina / 3333, omar / 4444).
Click **Test phone** (bottom right) and chat like a customer: say "hi", pick *I'm from an organization*, type "Hilton". Then open the Inbox as Sara and watch it arrive.
Try tracking with order `ORD-1001`.

## 2. Make it your own
* **Team** – add your 5–6 people, give each a **username and password** (Team → Add team member).
* **Organizations** – add each company, other names people use for it, the person who handles it, and a backup.
* **Order tracking** – add one sheet per company, then link it to OneDrive or drag its Excel file onto the page. Use *Merge* for daily updates (matching Order IDs are updated, the rest kept). Column names are flexible (e.g. "Order No", "Mobile", "Company"). Put phone numbers with country code (e.g. 923001234567) so customers see their orders just by messaging.
* **Settings** – edit every message the bot sends, and the four menu buttons.

### Order sheets: one per company (BAFL, other clients…)
**Order tracking → Add company sheet.** Give each company its own sheet: a name (e.g. `BAFL`), its OneDrive / SharePoint share link (or leave the link empty and upload its Excel file), and how often to re-read it. Each sheet has its own **Columns** button, so BAFL can have "P.R no / PO no / CN no" in different columns from another company. Syncing or uploading one sheet only replaces **that company's** orders; the others are never touched.

* A customer who sends a PO, P.R or CN number gets the answer from whichever sheet contains it.
* If the customer already told the bot which organization they are from (e.g. "I'm from BAFL"), that company's sheet is used first, so a PO number that exists in two companies' sheets shows the right one. Name the sheet the same as the organization (or one of its "other names").
* A customer already connected to a team member can still send just a number (e.g. `366809`) and the bot answers instantly from their company's sheet.
* If a number is in several sheets and the customer's company is not known, every match is shown with a `Company:` line.

### Microsoft app (client) ID — for OneDrive / Excel links
OneDrive often refuses to give a file to a program that is not signed in ("401 unauthenticated"), especially for the newer `1drv.ms/x/c/…` links. Give the desk a Microsoft app (client) ID, sign in once, and it reads your sheets as a real Microsoft user (read-only, through Microsoft Graph). Then every link works, even "Specific people" links, as long as the account you sign in with can open them.

1. **portal.azure.com** (a free Microsoft account is enough) → **App registrations** → **New registration**. Name `WhatsApp Desk`. Supported account types: *Accounts in any organizational directory and personal Microsoft accounts*. Leave Redirect URI empty. Register.
2. Copy the **Application (client) ID**.
3. **Authentication** → *Advanced settings* → **Allow public client flows = Yes** → Save.
4. **API permissions** → Add a permission → Microsoft Graph → **Delegated** → **Files.Read.All** (press *Grant admin consent* if your company requires it).
5. In the app: **Order tracking → Microsoft sign-in → Set up** (or Settings → Microsoft app (client) ID). Paste the client ID, press **Sign in with Microsoft**, open `microsoft.com/devicelogin`, type the code shown, and sign in with the account that can open your sheets. Then press **Sync now** on each sheet.

You can also set `MS_CLIENT_ID` (and optionally `MS_TENANT`) in `.env`. The refresh token is stored in `data/db.json`; keep that file private. Nothing is ever written to OneDrive.

### Scheduled email reports
**Reports → Email settings**: enter the mailbox the reports are sent from (Gmail: `smtp.gmail.com`, port 587, STARTTLS, use an *App password*; Microsoft 365: `smtp.office365.com`, port 587, STARTTLS, SMTP sign-in must be enabled for that mailbox). Press *Save & send test*.
**Reports → New report**: choose the data (organizations, statuses, updated in the last N days, text, columns), the files (Excel, PDF or both), the email addresses, the time and the days. Make as many reports as you like, each with its own data and its own people, e.g. "Shipped orders" to the warehouse every morning and one report per organization to its account manager every Monday. *Send now* sends immediately, *PDF / Excel* download a copy. Reports read the same order list as WhatsApp, so with the OneDrive link connected they always contain your latest Excel data. Times use the server's time zone (default Asia/Karachi, change with `TZ` in `.env`). If the server was off at the scheduled time, the report is sent when it starts again (within 90 minutes).

## Shared email inbox (fully integrated with Gmail)
Several Gmail addresses, several people, each seeing only their own companies' mail. Everything stays in step with Gmail.

1. **Gmail side (once per address):** turn on 2-Step Verification, then Google Account → Security → *App passwords* → create one. In Gmail → Settings → *Labels*, keep **All Mail** set to "Show in IMAP" (default).
2. **Email → gear button** (admin) → *Add Gmail address*. Add as many as you like. Optionally mark a mailbox as **dedicated to a company**: everything arriving there goes to that company's person.
3. **Organizations → Edit:** fill *Email domains or addresses* (e.g. `hilton.com, buyer@hilton.com`) and *Handled by* (+ backup). Mail from those senders goes to that person; a company name in the subject also matches. Unmatched mail waits in **Unassigned** for the admin.
4. **Each person sees only their own emails** (the admin sees everything).

**What syncs with Gmail (both directions):** read/unread, star, **Done = archive** (and *Move to inbox*), and labels (add, remove, create new ones; accents work). Changes made in Gmail itself, including deleting a mail, show up in the app at the next check (1–60 min, you choose or press *Sync*).
**What people can do:** read HTML emails (shown in a sandbox, remote pictures hidden until "Show pictures"), reply / reply all / new email with attachments, download attachments, search by subject, sender, label or company, filter by label or mailbox, hand a thread over. Replies are sent from the chosen Gmail address (name of the person + mailbox name) and land in Gmail's *Sent*; mail you send from Gmail directly also appears here.

Notes: the app reads Gmail's **All Mail**, so every label is visible, and drafts, spam and trash are ignored. Non-Gmail servers (e.g. Microsoft 365: `outlook.office365.com` / `smtp.office365.com`) work with read + star sync only; labels and archive are Gmail features. Attachments are stored in `data/mail/`. Removing a mailbox in the app never deletes anything in Gmail. No npm packages are needed.

## Retail shops and QuickBooks (Online and Desktop)
**Retail shops** page: every shop has an account number. In WhatsApp a shop chooses *Retail shop account*, sends its number and gets its details, **sales person**, price list (by region or per shop), balance and open invoices, and its orders. A shop that is new types **NEW**, answers a few questions (name, contact, phone, address, city, region: Sindh, Punjab, Khyber Pakhtunkhwa, Balochistan… editable under *Regions & settings*) and receives its own account number such as `RT-PB-0001`.

* **QuickBooks Online (live):** *Retail shops → QuickBooks Online → Connect*. Create an app at developer.intuit.com (QuickBooks Online and Payments, scope Accounting), paste its Client ID and secret, add the redirect address shown in the dialog to the Intuit app, and approve. The desk then reads customers, products and open invoices every few minutes, and **every shop that registers in WhatsApp is created in QuickBooks as a customer** (display name `Shop (RT-PB-0001)`, phone, address, and `Account No: …` in Notes). If QuickBooks is unreachable the shop is kept and sent later (*Send waiting shops*). Existing QuickBooks customers use the number written as `Account No: XXXX` in their Notes, otherwise `QB-<id>`. Region comes from the billing State/Province or City.
* **QuickBooks Desktop / Excel:** Desktop has no cloud connection, so export the customer list, products and open invoices to Excel/CSV and upload or link them (OneDrive, or a NAS folder). New shops are always appended to `data/retail-new-shops.csv` and can be downloaded as **New shops (QuickBooks CSV)** to import into Desktop.
* New shops can be marked *pending* until an administrator approves them (*Regions & settings*), but they are sent to QuickBooks straight away when automatic creation is on.
* Environment alternatives: `QBO_CLIENT_ID`, `QBO_CLIENT_SECRET`, `QBO_ENV` (`sandbox` or `production`). Intuit only accepts an https redirect address for Production (http://localhost is fine for testing).

## 3. Connect your real WhatsApp number with Meta's Cloud API (optional)
1. Go to https://developers.facebook.com → *Create app* → type **Business** → add the **WhatsApp** product.
2. In *WhatsApp → API Setup* copy the **Phone number ID** and an access token. (The temporary token expires in 24h; for production create a *System User* token in Business Settings with `whatsapp_business_messaging` permission.)
3. Copy `.env.example` to `.env`, fill in `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WEBHOOK_VERIFY_TOKEN`, `APP_SECRET`, change `ADMIN_PIN`, and set `SEED_DEMO=false` once you have added your own data. Restart the server.
4. Meta needs a **public https address** for the webhook. Host this on any server/VPS (`node server.js`, ideally behind a reverse proxy with https, kept running with pm2 or systemd), or for testing use a tunnel: `cloudflared tunnel --url http://localhost:3000` or `ngrok http 3000`.
5. In *WhatsApp → Configuration → Webhook*: Callback URL `https://YOUR-ADDRESS/webhook`, Verify token = your `WEBHOOK_VERIFY_TOKEN`. Then **subscribe to `messages`**.
6. Message your number from your phone. The dashboard switches from *Demo mode* to *WhatsApp connected*.

### WhatsApp calls (Cloud API)
With the Cloud API connected, the **Call** button beside a customer rings them on WhatsApp from your business number (audio runs in the browser; allow the microphone). Customers who call your number ring in the desk with Answer / Decline. Call results ("Call ended · 1:05", "Missed WhatsApp call") are written in the chat.
One-time setup in Meta: (1) **WhatsApp Manager → Phone numbers → your number → Calling → turn on** (or Settings → *Switch on calling for this number*); (2) **Developers → your app → WhatsApp → Configuration → Webhook → subscribe to the `calls` field** (as well as `messages`); (3) customers must **allow calls** before you can ring them: if they have not, the desk offers to send them a one-tap permission request. Meta may limit business-initiated calling to numbers that meet its eligibility rules.

## Things to know
* **24-hour rule.** WhatsApp only allows free-form replies within 24 hours of the customer's last message. After that, Meta requires an approved template message. The dashboard tells the agent when a reply is blocked.
* **Business-initiated messages** (e.g. pushing "your order shipped" without the customer asking) need approved templates. This version answers customers when they ask; proactive updates can be added with a template.
* **Data** is stored in `data/db.json`. Back it up. Keep the dashboard behind https if exposed to the internet; set `APP_SECRET`, and change the default admin password right after the first sign-in.
* **One WhatsApp number cannot also be used in the normal WhatsApp Business phone app** at the same time as the Cloud API (use a number dedicated to this).

## Files
```
server.js        web server, API, WhatsApp webhook
lib/bot.js       menu flow, organization matching, routing
lib/orders.js    Excel import and order lookup
lib/sync.js      company sheets: live OneDrive / SharePoint / folder sync
lib/msgraph.js   Microsoft app (client) ID sign-in + Graph file download
lib/qbo.js       QuickBooks Online: live customers/products/invoices, creates new shops
lib/reports.js   scheduled PDF + Excel email reports
lib/pdf.js       PDF writer
lib/mailer.js    email (SMTP) sender
lib/imap.js      Gmail/IMAP reader + email parser
lib/inbox.js     shared email inbox: routing, threads, replies
lib/xlsx.js      built-in .xlsx reader (no dependencies)
lib/whatsapp.js  WhatsApp Cloud API sender
public/          the dashboard
```

## Running on a Synology NAS (Container Manager)
1. DSM → Package Center → install **Container Manager**.
2. In File Station create `docker/whatsapp-desk` and upload the unzipped folder contents there. Copy `.env.example` to `.env` and fill it in (set `SEED_DEMO=false`).
3. Container Manager → **Project** → Create → path `docker/whatsapp-desk` → it picks up `docker-compose.yml` → Build and start. Your data lives in the `data` folder next to it, so updates never erase it.
4. Open `http://NAS-IP:3000` on your network to use the dashboard.
5. Public https for WhatsApp (pick one):
   * **Synology DDNS + reverse proxy:** Control Panel → External Access → DDNS (free `yourname.synology.me`). Control Panel → Security → Certificate → add a Let's Encrypt certificate. Control Panel → Login Portal → Advanced → Reverse Proxy → create a rule: source HTTPS `yourname.synology.me` port 443 → destination HTTP `localhost` port 3000. On your router forward port 443 to the NAS.
   * **Cloudflare Tunnel** (no router changes): run the `cloudflare/cloudflared` container pointing to `http://whatsapp-desk:3000`.
   Then use `https://yourname.synology.me/webhook` as the Callback URL in Meta. QuickConnect does not work for webhooks.

## OneDrive sheet link troubleshooting
If "Sync problem" says OneDrive refused access even though the file is set to *Anyone with the link can view*: newer `1drv.ms/x/c/...` links often cannot be read automatically. In OneDrive open the file → Embed → Generate, copy the address inside `src="…"`, and paste that instead. The app now also tries several other download methods and lists what it tried in the error message.

### Most reliable option: read the Excel file from a folder on your NAS (no link needed)
1. On the Synology, install **Cloud Sync** and sync your OneDrive folder (or just the file) to a NAS folder, e.g. `docker/whatsapp-desk/sheets`.
2. Keep the `./sheets:/sheets:ro` line in `docker-compose.yml` (already added), so the container sees that folder.
3. In the app, paste the path instead of a link in a company sheet: `/sheets/bafl.xlsx` (your file name), choose how often to check, **Save**. Editing the sheet in Excel updates OneDrive → the NAS → the app.

## Order tracking by PO / P.R / CN number
**Order tracking → Columns** on a company sheet (admin): choose the Excel **tab**, the **header row** (found automatically, so title rows above the headers are fine) and which column is **P.R no**, **PO no** and **CN no** (consignment / tracking). Columns with no header can be picked as "Column C". Tick the extra **details** customers should see (address, order date, dispatch date, packages…). A live preview shows exactly the WhatsApp reply.
Customers can then send any PO, P.R or CN number (e.g. `366809`) and get the status and details back. If the sheet has no Status column the app uses *Dispatched* (CN or dispatch date present), *Self collection* (CN says "self") or *Pending dispatch*. Works with the OneDrive link, the NAS folder path, or a file upload.

## Call / WhatsApp, PO-P.R finder, tracking suggestion, AI assistant
* **Phone numbers:** *Team → Phone* (or when adding a member) – save each person's number with country code (`923001234567`; `0300…` is converted automatically).
* **Customer calls the person who handles their company:** the customer types **call** in WhatsApp and gets the handler's name, number and a `wa.me` link (main person, or the backup if the main person is off duty). The hand-over message also tells them to type *call*.
* **Find PO / P.R / CN** (left menu): type any part of a PO, P.R, CN or order number. Every match shows status, company, customer, courier, and **Call / WhatsApp** buttons for the customer's number on the order *and* for the team member who handles that company (plus backup). Buttons: *Copy details*, *Open chat*, *Send tracking in chat*.
* **Tracking suggestion:** when the customer's latest message is a PO/P.R/CN number or a tracking question ("where is my order?"), a yellow banner appears above the message box with the ready-made details – **Send tracking details**, **Edit first** or **Dismiss**. If no order matches it offers a message asking for the PO / CN number.
* **AI assistant** (right panel in every chat): **Suggest a reply** puts a draft in the message box; **Ask** gives step-by-step guidance. Admins open **AI settings** to choose Google Gemini or Anthropic Claude and paste the API key (or set `GEMINI_API_KEY` / `ANTHROPIC_API_KEY` in `.env`). Without a key it still drafts replies from the order data. The AI never sends anything by itself.

## Email signature with a GIF (each team member)
**Email → My signature** (left menu of the mail screen, or click the grey signature line under any message you are writing). Everyone edits only their own signature.
* Write the text with the toolbar (bold, colour, links…) or press *Fill with my name & phone*.
* **GIF / picture:** upload a GIF, PNG, JPG or WebP (max 1.5 MB), *or* paste a direct `https://…gif` link. Pick the width. The preview shows exactly what the receiver sees.
* The signature is added automatically to new emails, replies, forwards and scheduled emails, and also appears under the message while you write. Untick *Add this signature* to switch it off.
* An uploaded GIF is attached inside the email (inline), so Gmail and Outlook show it and it animates. A Giphy/Tenor *page* address does not work; use the direct `.gif` link.

## "Except" rules (keep a domain / address away from one person)

In **Email → Routing rules → Add a rule**, choose **Except: hide these domains / addresses from this person**, type the domain(s) or address(es), pick the team member and (optionally) one mailbox. That person then never gets, sees, searches or is notified about mail from / with those addresses (sender, To / CC, forwarded original) — even if they have an *All mail of one mailbox* rule. Subdomains are included (`secret.com` also covers `x.secret.com`). Admins always see everything, and a conversation you hand to someone by hand or share with them stays visible to them. Press **Apply to existing mail** to take already-routed conversations back to *Unassigned*.

Type one of your own mailbox addresses (e.g. `huzaifa@mrenterprises.co.uk`) as the except address to hide that **whole mailbox** from the person: its mail is gone for them and it disappears from their mailbox picker. Team members only see the mailboxes where they have assigned mail, a rule, or full access. The original Gmail labels are hidden from the team by default (Mailbox settings → *What team members can do*); members make their own private labels instead.

## One person runs one mailbox (all mail rule with except list)

*Routing rules → All mail of one mailbox*: pick the mailbox and the person, then optionally (1) **Except these domains / addresses** — they never get or see those, (2) **Also give them all other mail and all unassigned mail of this mailbox** — new and existing unassigned conversations of that mailbox go to them (specific domain rules for other people still win), (3) **Only this mailbox** — every other mailbox is hidden from them. Every rule has a pencil button to edit it; press **Apply to existing mail** afterwards.

## Routing mail by CC, To and forwarded mail (colleague → client → team member)
Incoming mail is now matched on **everyone involved**, in this order: the sender, the To / CC addresses, then the original sender inside a forwarded mail (`From: …` lines). The first address that matches a routing rule or a company goes to that company's person (backup if they are off duty).
* **My company's own addresses** (Email → Routing rules): add your own domains/addresses (e.g. `mrenterprises.com`). Mail from a colleague is then routed by the *client* in CC or in the forwarded text, not by the colleague. An explicit rule on a colleague's address still works.
* **Filter from an open conversation** (admin, the tag icon in the toolbar): pick the client address (or everyone at their domain), pick the team member, and optionally hand the conversation over right away. This creates a routing rule, so future mail like it goes to that person.
* The conversation header shows *(matched address)* when the person was chosen from CC/forwarded text. *Apply to existing mail* re-routes old conversations the same way (conversations you handed over by hand are left alone).

## Retail shops: admin + assigned people, one region each
The **Retail shops** page is visible only to the administrator and to team members the administrator gives regions to: **Team → Retail regions (sees only these)** – tick one or more regions per person.
* A person sees **only the shops, balances/invoices and totals of their own regions**. Other regions are completely hidden from them, and the QuickBooks / file-upload settings are admin only.
* **WhatsApp chats with retail shops** follow the same rule: you see a retail chat only if it is yours (assigned to you) or from one of your regions. This also covers live updates and direct links.
* People with no retail region do not get the menu item, and the server refuses the data. Only the administrator can change regions.

## Sign-in: username + password
* The sign-in page no longer lists your team. Each person types their own **username and password**.
* **Existing installs keep working:** the first time the new version starts, every person gets a username (their first name in lower case, e.g. `sara`) and their old PIN becomes their password. The administrator can change both under **Team → Username & password**; everyone can change their own password (**Change password**, needs the current one).
* Passwords are stored only as salted hashes, must be at least 6 characters, and a password change signs that person out of other devices. After 6 wrong tries for a username the sign-in is paused for 10 minutes.
* Only the administrator sees usernames of other people. Forgotten password: the administrator sets a new one.

## Team page layout
Each team card is compact (name, @username, on-duty switch, phone with Call/WhatsApp, "Looks after"). Click **Settings** on a card to open its details — phone, username & password, retail regions (admin) and *Remove from team*. They stay hidden until you click, and the panel stays open while you edit.


## Latest changes
* **Reports:** CC and BCC boxes. Every column of each company sheet can be picked (with *Select all*). `#N/A` cells are treated as empty. Link columns (tracking link, image link) appear as a clickable **Open link** / **View image** in both Excel and PDF.
* **WhatsApp tracking asks for the organization first.** The customer names the organization (a sheet name, a name inside the sheet, or an organization name / other name from the Organizations page, e.g. add `BAFL` as another name of BANK AL FALAH). Only that organization's sheet is then searched. Typing *change* picks another organization. The three messages are editable under Settings.
* **Image / link columns in WhatsApp:** the link is shown in the reply (SharePoint links get `?download=1`), and when WhatsApp is connected the picture or PDF is also sent as a document the customer taps to save to the phone. Private OneDrive files need the Microsoft sign-in (see above).

## Keyboard shortcuts (Gmail style)

Press `?` in the Mail screen (or click the keyboard button in the top bar) for the full list. On a Mac use ⌘ instead of Ctrl.

**While writing (compose window and reply box):** Ctrl+Shift+C add Cc · Ctrl+Shift+B add Bcc · Ctrl+Shift+F change From · Ctrl+Enter send · Ctrl+Shift+D discard · Esc save draft & close · Ctrl+K link · Ctrl+B/I/U · Ctrl+Shift+7/8 lists · Ctrl+Shift+9 quote · Ctrl+Shift+L/E/R align · Ctrl+Shift+5/6 text size · Ctrl+[ / ] indent · Ctrl+\ clear formatting.

**Go to:** `g` then `i` Inbox, `s` Starred, `t` Sent, `d` Drafts, `c` Scheduled, `e` Done, `m` Important, `p` Spam, `b` Bin, `a` All mail, `u` Unassigned, `l` a label.

**List / conversation:** `c` compose · `d` compose full screen · `/` search · `j`/`k` move · `o`/Enter open · `x` select · `s` star · `e`/`y` archive · `#`/Delete bin · `!` spam · Shift+I/U read/unread · `+` important · `l` label · `r` reply · `a` reply all · `f` forward · `n`/`p` next/prev message · `;`/`:` expand/collapse all · `[`/`]` archive & newer/older · `u` back to list · `*` then `a n r u s` select · Shift+N refresh · Esc back/clear.

The reply box now also has a Bcc field.

## WordPress / WooCommerce store (new)

Left menu → **Store**. Admins connect the shop under **Connection & PDF**; the whole team uses **Products**.

* **Connect.** In WordPress: WooCommerce → Settings → Advanced → REST API → *Add key* (Read access is enough). Paste the shop address, Consumer key and Consumer secret in the desk and press *Test connection*, then *Sync now*. The desk then checks for new orders every few minutes (you choose how often). Products are refreshed hourly (or with *Sync now*).
* **Instant orders (optional).** WooCommerce → Settings → Advanced → Webhooks → *Add webhook*: topic *Order created*, delivery URL `https://YOUR-DESK/webhooks/woo`, secret = the one shown in the desk. New orders then arrive at once. The address must be reachable from the internet (not localhost).
* **Orders.** Shop orders appear in *Order tracking* (status read-only, it comes from WordPress) and are found when a customer sends the order number or their phone number. A courier + CN written by a shipment-tracking plugin (e.g. *Advanced Shipment Tracking*) fills the courier / CN columns, so the **Track order** button opens the courier's tracking page.
* **Order PDF.** When a new order arrives (status *processing*, *on-hold* or *completed*, changeable) the customer gets a professional PDF order confirmation on WhatsApp with your logo, items, totals, payment status, courier / CN and a tracking link. Each order is sent once, and orders that already exist when you first connect are never sent. The team can open or send the PDF of any order with the **PDF** / **Send on WhatsApp** links in *Order tracking* and in the customer panel. Logo, colour, business details, title, footer and the WhatsApp message are set in *Connection & PDF* (*Preview PDF* shows a sample).
* **Products on WhatsApp.** *Products* lists the shop's catalogue with search. **Send to a chat** (or the cart button in a chat's header) sends the product as a picture + price + link. With the official WhatsApp API and a **Catalog ID** entered, it is sent as a native WhatsApp catalog card instead (the product must be in your Meta catalog: install the free *Facebook for WooCommerce* plugin and connect the catalog there).
* Good to know: the PDF uses the built-in PDF fonts, so Urdu / Arabic letters in a name or address print as “?”. With the official WhatsApp Cloud API, WhatsApp only lets the desk send a file first to customers who wrote in the last 24 hours (an approved message template would be needed otherwise); with the linked phone there is no such limit.

## Mail update: team labels, attachment chips, faster actions
- **Admin → Gmail mailboxes → "What team members can do" → "Show the original Gmail labels…"**
  Ticked (default): everyone sees the Gmail labels, as before.
  Unticked: team members do not see the labels that already exist in Gmail. They create their own labels (private to each person, kept in the app, never written to Gmail), put them on their conversations, open them from the left list and use them in their filters. The admin still sees every Gmail label.
- **Attachment chips in the mail list**: PDF / image / file chips (up to 3, then "+N") under each mail, like Gmail. Click one to open it without opening the mail (it stays unread).
- **Speed**: opening a mail and Read / Unread / Star / Done / Delete / Label now change on screen at once. Gmail is updated in the background over one kept-open connection (before, every click made a new Gmail login and waited for it, then reloaded the whole mailbox).

## Email: ordering, loading all Gmail, and search (update)
* **New mail is ordered by when Gmail received it** (not the sender's `Date:` header, which can be hours off), so a new email lands on top at once and flashes blue for a few seconds.
* **All old Gmail is loaded in the background**, newest first, on its own connection and several mails per round trip, with a "Loading all your Gmail… N left" bar. It never delays the 10-second check for new mail.
* **Search works like Gmail**: `from: to: cc: bcc: subject: label: in: is: has:attachment filename: larger: smaller: after: before: older_than: newer_than:`, `"exact phrase"`, `-exclude`, `OR`, `{a b}`, `( )`. Results appear instantly from the mail already loaded, then Gmail itself searches ALL mail (any language) and any hit not loaded yet is fetched automatically. The box shows suggestions (operators, people, labels) and your recent searches; Enter searches at once, Esc clears.

## Overview, Find PO and ERP integrations (update)
* **Overview → Orders**: filters for member and company, period buttons (All time · Today · Week · Month · Year) or a From–To date range, and a **Clear filters** button. Cards show **Dispatched · Self · Pending** (tap one to open the list in Find PO). The old team-members table moved to Find PO.
* **Find PO / P.R**: the same panel (with the member table) above the number search. The filters also narrow the search; with no number typed, the matching orders are listed.
* How an order is grouped: *Pending* = status says pending, or confirmed / processing / packed / empty; *Self* = status or courier says self / collection / pick-up; *Dispatched* = dispatched, shipped, out for delivery, delivered, or it already has a CN. Cancelled / returned are counted as "other". Periods use each order's DC date / order date.
* **Integrations** (admin): (1) read orders from any ERP address (REST / JSON / OData / CSV link, with sign-in, paging and field mapping; starting points for ERPNext, Business Central, SAP, Odoo); (2) **Push API** — `POST /api/erp/push` with an API key, and `GET /api/erp/orders` to read back; (3) **webhooks** to tell the ERP when a status changes here (optionally signed, optional custom body).

## Edit button on a DC: update it here, the Excel sheet follows (new)

In **Company report** every DC row has an **Edit** button (blue on pending ones). It opens a small form: **Status, Courier, CN no, Dispatch date, Received by, Notes**. Press **Save** and the change is written into that row of the company's Excel sheet and shown in the app at once (counts, filters and the pending list update too).

* **OneDrive / SharePoint link:** needs the Microsoft sign-in with *edit* permission. In Azure → your app → API permissions → add Microsoft Graph → Delegated → **Files.ReadWrite.All**, then press **Sign in with Microsoft** once more. The signed-in account must be able to edit the file. Only the changed cells are written (it uses the Excel API; if that is not available for the file, it downloads, changes and uploads the file with a version check).
* **File on the server (folder path):** the .xlsx is changed in place, so the folder must be shared with the app with write access.
* **Sheet uploaded by hand:** there is no sheet to write to, so only the app's copy changes.
* Only fields that exist as columns in the sheet can be edited (others are greyed out). Dispatch date goes to a column with "dispatch" in its name (or "Last updated").
* Safety: before writing, the app checks that PO / P.R / CN in that Excel row still match. If someone sorted or edited the sheet meanwhile, nothing is written and it asks you to press **Sync now**.
* After upgrading, each sheet learns its row/column positions on its next sync (within a few minutes, or press **Sync now**).

## PO follow-up (admin → "PO follow-up")

* **What counts as a DC:** in a sheet that has *DC no*, *Cost code / Branch code* and *Description / Address* columns, a row is a DC only when all three are filled in. Rows that only hold a pre-filled DC number are ignored. PO and P.R (Req no) may be empty. Excel errors such as `#N/A` are treated as empty.
* **Waiting for a PO:** every DC that is dispatched (dispatch date / CN / dispatched status) and has no PO. A DC leaves the list as soon as it has a PO, typed in the app or in your Excel sheet.
* **Add a PO:** type it next to the DC (or use *Add many POs*: one `DC PO` pair per line). It is kept in the app and, when the sheet can be written to, also written into the PO column of the Excel file.
* **Reminder mails:** *New reminder* → email of the person who makes the PO, first time of day, repeat every N hours until a chosen time, days of the week, PDF and/or Excel attached. The mail asks them to make the purchase orders and repeats until no DC is left waiting. Uses the same email account as Reports.

## Email stays fast: one year in the app, older mail on your NAS (new)

* The app keeps the last **365 days** of email. Everything older is moved (a few hundred conversations at a time, in the background, starting 20 seconds after the app starts) to the archive folder (`MAIL_ARCHIVE_DIR`, `/archive` in Docker). Point that folder at a shared folder on your Synology in `docker-compose.yml`. Nothing is deleted from Gmail.
* **Email → More → Older mail (archive)** searches that folder (sender, subject, label, organization, words from the mail, attachment names) and opens any conversation with its pictures and attachments. It is read-only; press **Restore to my mailbox** to reply or forward (it stays in the mailbox for 30 days, then goes back to the archive).
* Loading old Gmail in the background now stops at one year, so it never fills the app again. Change the window with `MAIL_KEEP_DAYS`.
* If the archive folder cannot be reached, nothing is removed from the app; it tries again 10 minutes later (look for "mail archive failed" in the log).
* If `db.json` can ever not be read, the app now keeps a copy (`db.json.broken-<time>`) instead of overwriting it.

## PO follow-up access (v3)
- Every signed-in team member sees **PO follow-up**: waiting list, add a PO / add many POs, DC + quotation files, Excel / PDF download.
- **Admin only:** the *ERP link* section (address + sign-in header), the *Reminder mails* cards, and **Companies shown**.
- **Companies shown** (admin): untick a company and its DCs disappear everywhere (page, Excel / PDF, reminder mails, adding POs) until the admin ticks it again. New companies show by default.
- A team member's *Email this DC* button only appears when the admin has a reminder for that company; it goes to the PO maker set there.

## ScanSheet is a backup only (Admin → Scan backup)

Entries saved in the ScanSheet app are **not orders**: they are never counted in Overview, Company report, Order tracking or PO follow-up. They are kept as a backup in two places:

* files in `data/scan-backup/` (on Synology this is the desk's `data` folder; change with `SCAN_BACKUP_DIR` in `.env`): `scan-YYYY-MM.csv` (opens in Excel) and `scan-all.jsonl` (full detail);
* the **Scan backup** page (administrator only), which checks every entry against your company sheets (by CN, or by DC + company): **Missing in sheet**, **CN differs**, **In sheet**. Use *Copy* (one row) or *Copy these rows* and paste into your sheet, or download Excel.

Entries that older versions stored as a "Scan sheet" company are moved to the backup automatically on the first start.

## Scan backup: auto-add missing entries to the company sheet (new)
Scan backup page: entries marked **Missing in sheet** are added to that company's OneDrive Excel sheet automatically.
* Every 5 minutes the desk re-reads each company sheet (so nothing is added twice), and entries still missing after 15 minutes
  (`SCAN_AUTOFIX_MIN` in `.env`, so the NAS has its own chance first) are added below the last row, matched to the sheet's own columns
  (DC, company, CN, courier, branch, date, entered by, image link ...). The next read shows them as *In sheet*.
* **Add missing to sheets now** button: same thing immediately. `SCAN_AUTOFIX=off` in `.env` switches it off.
* Needs Microsoft sign-in with edit permission (Order tracking page) and each company's sheet synced once. The company is matched by
  sheet name / organization. Sheets that are plain files on the server are not written (use Copy there). Errors show per entry.

## Daily report (end-of-day review)
Open **Daily report** in the left menu (administrator). Tick what you want in it, choose the day, then:
- **Show report** – read it on screen; **PDF** / **Excel** – download it; **Send now** – e-mail it.
- **Send automatically every day** – set a time and the address(es); the same ticked sections are e-mailed every day (needs Reports → Email settings or a Gmail mailbox).

Sections: Summary of the day · What customers asked (with who answered: AI, menu bot or a team member) · Tracking requests (found / not found) ·
Needs follow-up (customers still waiting) · Handed to the team · Team performance (replies, response time) · By organization · AI insights
(Gemini / Claude groups the day's questions into topics, problems and suggestions; one small request, review before acting).
Periods: today, yesterday, last 7 days or any date. Data is collected from this version onward (answers by AI vs menu bot and tracking / hand-off events are logged as they happen).

## Auto mail & dispatch follow-up (Settings → "Auto mail & dispatch follow-up")
Switch it on in Settings. New status / delivery e-mails from registered companies that name a PO / P.R / DC / CN number are answered with the
order details (draft for approval, or sent automatically). If the order is still pending dispatch, the dispatch person set for that company is asked
on WhatsApp; their answer is saved, the customer is told by e-mail, they are reminded when they do not answer, you are alerted after the last
reminder, and the customer gets the CN mail when the order sheet shows it as dispatched. Extra rules, company facts, custom answers and shared
columns are edited in the same card. Code: lib/automail.js, public/automail.js.

## v1225: renamed columns are followed (DC items sync)
After every read, DC items sync remembers which column of each tab served which role (Item, Qty, DC no, PO no, Address, branch columns ...). If you rename a heading in the original sheet (e.g. `NAME OF ITEMS` -> `Product Title`) or move the column, the next read still uses that same column, and the DC items sync page shows the new heading ("Heading renamed in the sheet, followed automatically"). A heading typed under *Advanced -> column names* is updated to the new name as well. No need to press anything: the sheet is read again every few minutes. Needs at least two of the other headings of that row to still be in place, so a wrong row is never taken for the heading row.

## v1226: Order tracking fills #N/A from a STATUS sheet
**Order tracking -> Columns -> DC items file -> Copy missing data from another file** now also offers **This same workbook (another tab)**, so the STATUS SHEET tab next to your tracking tab can be the place the CN (also `SELF/CN`), courier, parcels, date and image link are copied from. A cell that is `#N/A` (or any formula error) in the tracking tab counts as empty and is filled from the matching row of that tab (matched by DC no, else PO no, else P.R no). Formula errors in the other tab are never copied. A second workbook linked as another order sheet works the same way.
Together with **Use DC items sync as the master list** (same page), the DC no / PO / P.R / branch / address that your sheet does not have are filled from DC items sync. Only empty cells are filled; nothing you typed is overwritten.

## v1227: DC address / branch from the right place
In DC items sync, the customer address (and date, person, phone, branch) written in the header above an invoice-style table now belongs only to the DC written in that header. Before, every other DC of a long table (e.g. the FROM DC tab) took the first invoice's address, so thousands of DCs in Company report showed one address. A DC without its own address column now gets its address, branch name, region / city, person and contact from the **branch list** (Sheet4 / OVERALL DATA ... by branch code); a DC the sheet does not have yet (added from DC items sync) gets them the same way. Press **Read all now** in DC items sync once after updating.

## v1228: daily pending-dispatch report, dispatched mail as a table, cheque print
* **Daily report to the dispatch person (Settings -> Auto mail & dispatch follow-up -> Dispatch follow-up on WhatsApp).** Tick *Every day, send each dispatch person ONE WhatsApp report*, choose the time. Each dispatch person (from the company -> dispatch person list) gets one message with every order that is still pending dispatch and that customers asked about by e-mail: PO / DC / P.R, company, branch, address, who asked and since when, the promised date. *Send the report now* sends it at once. They answer with `AM12 tomorrow` or `AM12 dispatched CN 123456` as before.
* **Dispatched mail.** When an order that a customer mailed about shows as dispatched in Order tracking, the person who mailed gets the order as a table (Company, DC NO., PO No, P.R No, CN No, ADDRESS, Branch, Status, Dispatch date, Courier, PARCEL, tracking link). This now works even when no dispatch person / WhatsApp is set: the order is just watched. Switch *Mail the customer when ...* (customerUpdates) controls it. If you edit the draft text before sending, your text is sent instead of the table.
* **Cheque details -> Print.** The payment advice / cheque list print page now has a white page (it showed dark grey in the installed app), a **← Back** button (also Esc or Alt+←), and its table fits the width.

## Welcome menu: only 3 buttons + AI bot answers the rest (MERGED)
Customers see only **Guide & information**, **Track my order** and **Talk to our team** (Settings -> Menu buttons -> tick "Show this button" to change). Whatever else they type is answered by the AI bot: open Settings -> AI assistant, paste your **Gemini** key, switch on **AI auto-reply** (it is on by default for new installs; an install that already saved it as off keeps off). A plain greeting (hi, salam) still shows the menu. Hidden sections (organization, retail account, call) can no longer be opened by typing keywords; the number in "type *4*" texts is automatically changed to the real number of the Talk to our team button (3). The AI is told never to give bank/payment details, CNIC/tax numbers, passwords or keys, system/ERP/OneDrive details or links, staff private contacts, costs or margins, or other customers' data; on top of that every answer is cleaned of internal links, key-like codes and e-mail addresses / phone numbers that were not in your own info.
