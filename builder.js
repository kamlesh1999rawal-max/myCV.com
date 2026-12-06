/* ==========================================================
   myCV.com - builder.js
   The CV page (create.html): the form on the left and the
   live CV on the right.
   ========================================================== */

document.addEventListener("DOMContentLoaded", function () {

  var editor = document.getElementById("editor");
  if (!editor) return;                       // not the CV page

  var cvBox = document.getElementById("cv-box");
  var cvPage = document.getElementById("cv-page");
  var stage = document.getElementById("preview-stage");
  var templateSelect = document.getElementById("template-select");

  /* ----------------------------------------------------------
     1. Labels for the sections that hold a list of entries
     ---------------------------------------------------------- */
  var LISTS = {
    education: {
      name: "Education",
      title: "Degree or course", place: "School or university", years: null, details: "Details (optional)",
      rich: true,
      // Education has an address and two year boxes instead of one "Years" box
      city: "City", country: "Country", start: "Start year", end: "End year"
    },
    experience: {
      name: "Job",
      title: "Job title", place: "Company", years: null, details: "What you did",
      rich: true,
      // Work experience has a company link and dates with month + year
      link: "Company link (optional)",
      startMonth: "Start month", startYear: "Start year", endMonth: "End month", endYear: "End year"
    },
    projects: {
      name: "Project",
      title: "Project name", place: "Your role", years: null, details: "What the project was",
      // Projects have a link, dates with month + year, and a text box with
      // font, bold, italic, underline and bullet buttons
      link: "Project link (optional)",
      startMonth: "Start month", startYear: "Start year", endMonth: "End month", endYear: "End year",
      rich: true
    },
    certifications: {
      name: "Certification",
      title: "Certificate name", place: "Given by", years: "Year", details: null
    },
    custom: {
      name: "Your section",
      title: "Section title", place: null, years: null, details: "What to write in this section",
      rich: true
    }
  };

  /* ----------------------------------------------------------
     2. The CV data. Starts with sample text.
     ---------------------------------------------------------- */
  function sampleData() {
    return {
      photo: "", styles: {},
      name: "Kamlesh Rawal",
      title: "Marketing Manager",
      email: "hello@mycv.com",
      phoneCode: "",
      phone: "+00 123 456 789",
      country: "Country",
      province: "",
      district: "City",
      link: "",
      objective: "Marketing manager with 6 years of experience, looking to lead brand growth at a global company.",
      objectiveRich: true,
      skills: "Branding, SEO, Content, Analytics",
      education: [
        { rich: true, title: "BBA, Marketing", place: "City University", city: "", country: "", start: "2015", end: "2019", details: "" }
      ],
      experience: [
        { rich: true, title: "Marketing Manager", place: "Bright Media", link: "", startMonth: "Mar", startYear: "2022", endMonth: "Present", endYear: "", details: "Led a team of 5 and planned yearly campaigns." },
        { rich: true, title: "Marketing Executive", place: "Nova Retail", link: "", startMonth: "Jun", startYear: "2019", endMonth: "Feb", endYear: "2022", details: "Managed social media and email marketing." }
      ],
      projects: [
        { title: "Brand Relaunch", place: "Project lead", link: "", startMonth: "Jan", startYear: "2023", endMonth: "Aug", endYear: "2023",
          rich: true, details: "<ul><li>Redesigned the brand and the website.</li><li>Grew website visits by <b>40%</b>.</li></ul>" }
      ],
      certifications: [
        { title: "Digital Marketing Certificate", place: "Marketing Institute", years: "2021", details: "" }
      ],
      custom: []
    };
  }

  function emptyData() {
    return {
      photo: "", styles: {},
      name: "", title: "", email: "", phoneCode: "", phone: "",
      country: "", province: "", district: "", link: "",
      objective: "", objectiveRich: true, skills: "",
      education: [], experience: [], projects: [], certifications: [], custom: []
    };
  }

  // Which saved CV is open. The list of saved CVs lives in script.js.
  moveOldCVIntoList();
  var cvId = null;
  try {
    cvId = localStorage.getItem("mycv-current");
  } catch (error) {}
  if (!cvId) {
    cvId = newCVId();                          // a brand new CV
    try {
      localStorage.setItem("mycv-current", cvId);
    } catch (error) {}
  }

  function findRecord(list) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === cvId) return list[i];
    }
    return null;
  }

  // Read this CV from the saved list
  function loadData() {
    try {
      var record = findRecord(readCVList());
      var saved = record && record.data;
      if (saved && typeof saved === "object") {
        var base = emptyData();
        for (var key in base) {
          if (saved[key] !== undefined) base[key] = saved[key];
        }
        // An older version had one "Years" box for education, like "2015 - 2019".
        // Split it into start year and end year.
        for (var e = 0; e < base.education.length; e++) {
          var old = base.education[e];
          if (old.years && !old.start && !old.end) {
            var parts = old.years.split("-");
            old.start = (parts[0] || "").trim();
            old.end = (parts[1] || "").trim();
          }
          old.years = "";
        }
        // The same for work experience, like "2022 - Now".
        for (var w = 0; w < base.experience.length; w++) {
          var job = base.experience[w];
          if (job.years && !job.startYear && !job.endYear && !job.endMonth) {
            var bits = job.years.split("-");
            job.startYear = (bits[0] || "").trim();
            var last = (bits[1] || "").trim();
            if (/^(now|present)$/i.test(last)) {
              job.endMonth = "Present";
            } else {
              job.endYear = last;
            }
          }
          job.years = "";
        }
        // Projects: an older version had one "Year" box and plain text.
        for (var p = 0; p < base.projects.length; p++) {
          var project = base.projects[p];
          if (project.years && !project.startYear && !project.endYear) {
            project.startYear = project.years;
          }
          project.years = "";
          if (!project.rich) {
            project.details = esc(project.details).replace(/\n/g, "<br>");
            project.rich = true;
          }
        }
        // Older versions kept Career Objective and the details of
        // education, jobs and own sections as plain text.
        if (!saved.objectiveRich) {
          base.objective = esc(base.objective).replace(/\n/g, "<br>");
          base.objectiveRich = true;
        }
        ["education", "experience", "custom"].forEach(function (listName) {
          for (var r = 0; r < base[listName].length; r++) {
            var item = base[listName][r];
            if (!item.rich) {
              item.details = esc(item.details).replace(/\n/g, "<br>");
              item.rich = true;
            }
          }
        });
        // An older version had one "City and country" box. Keep that text.
        if (saved.location && !base.country && !base.province && !base.district) {
          base.district = saved.location;
        }
        return base;
      }
    } catch (error) {
      // Nothing saved, or saving is not allowed here.
    }
    return sampleData();
  }

  // Save this CV into the list shown on the My CVs page
  function saveData() {
    var list = readCVList();
    var record = findRecord(list);
    if (!record) {
      record = { id: cvId };
      list.push(record);
    }
    record.data = data;
    record.template = template;
    record.updated = Date.now();
    writeCVList(list);
  }

  var data = loadData();

  var template = "Classic";
  try {
    template = localStorage.getItem("mycv-template") || "Classic";
  } catch (error) {}
  templateSelect.value = template;
  if (templateSelect.value !== template) {       // unknown name: fall back
    template = "Classic";
    templateSelect.value = template;
  }

  // A saved CV that was given a different template on the template page
  var openRecord = findRecord(readCVList());
  if (openRecord && openRecord.template !== template) {
    saveData();
  }

  /* ----------------------------------------------------------
     3. Small helpers
     ---------------------------------------------------------- */

  // Makes text safe to place inside HTML
  function esc(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function paragraph(text) {
    if (!text || text.trim() === "") return "";
    return "<p>" + esc(text.trim()).replace(/\n/g, "<br>") + "</p>";
  }

  /* ----------------------------------------------------------
     Styles for one-line boxes (name, email, job title, dates, ...).
     The style applies to the whole box and is kept in data.styles
     or, for an entry, in item.styles.
     ---------------------------------------------------------- */
  var FONT_STACKS = {
    "Manrope": '"Manrope", Arial, sans-serif',
    "Georgia": "Georgia, serif",
    "Arial": "Arial, sans-serif",
    "Times New Roman": '"Times New Roman", serif',
    "Courier New": '"Courier New", monospace'
  };
  // Older CVs used Small / Large / Extra large. New CVs use a number from 1 to 100.
  var SIZE_EM = { "2": "0.85em", "4": "1.25em", "5": "1.5em" };
  var MAX_SIZE = 100;

  // A size number from 1 to 100, or 0 when it is not one
  function sizeNumber(value) {
    var n = Number(value);
    return n >= 1 && n <= MAX_SIZE && Math.floor(n) === n ? n : 0;
  }

  // The CSS font-size of a style: a number (px on the CV page), or an older word size
  function sizeCss(st) {
    if (sizeNumber(st.px)) return st.px + "px";
    return SIZE_EM[st.size] || "";
  }

  function styleCss(st) {
    if (!st) return "";
    var css = "";
    if (st.font && FONT_STACKS[st.font]) css += "font-family:" + FONT_STACKS[st.font] + ";";
    if (sizeCss(st)) css += "font-size:" + sizeCss(st) + ";";
    if (st.b) css += "font-weight:700;";
    if (st.i) css += "font-style:italic;";
    if (st.u) css += "text-decoration:underline;";
    return css;
  }

  // Wraps a value in its style. <mark> is used so template rules for <span> don't touch it.
  function wrapStyle(html, st) {
    var css = styleCss(st);
    return css ? "<mark class='st' style='" + css + "'>" + html + "</mark>" : html;
  }

  // A top-level value, like the name or email
  function sv(key, text) {
    return wrapStyle(esc(text), data.styles && data.styles[key]);
  }

  // A value of one entry, like a job title or a school
  function iv(item, key, text) {
    return wrapStyle(esc(text), item.styles && item.styles[key]);
  }

  function section(title, body, titleHtml) {
    if (!body) return "";
    return '<div class="c-h">' + (titleHtml || esc(title)) + "</div>" + body;
  }

  // Turns a list of entries (education, jobs, ...) into CV text
  function entries(list, wrap) {
    var html = "";
    for (var i = 0; i < list.length; i++) {
      var item = list[i];

      // Years: either one box ("2022 - Now") or start year + end year
      var years = item.years || "";
      if (item.start || item.end) {
        years = [item.start, item.end].filter(Boolean).join(" - ");
      }

      // Work experience: month + year, like "Mar 2022 - Present"
      if (item.startMonth || item.startYear || item.endMonth || item.endYear) {
        var from = [item.startMonth, item.startYear].filter(Boolean).join(" ");
        var to = item.endMonth === "Present"
          ? "Present"
          : [item.endMonth, item.endYear].filter(Boolean).join(" ");
        years = [from, to].filter(Boolean).join(" - ");
      }

      // Place: the school or company, then city and country if they are filled in,
      // then the company link. Each part keeps its own style.
      var placeBits = [];
      if (item.place) placeBits.push(iv(item, "place", item.place));
      if (item.city) placeBits.push(iv(item, "city", item.city));
      if (item.country) placeBits.push(iv(item, "country", item.country));
      var place = placeBits.join(", ");
      if (item.link) place = place ? place + " \u00b7 " + iv(item, "link", item.link) : iv(item, "link", item.link);

      var hasDetails = item.rich ? hasText(item.details) : !!item.details;
      if (!item.title && !place && !years && !hasDetails) continue;
      var one = '<div class="c-item"><b>' + iv(item, "title", item.title) + "</b><span>" +
                (years ? iv(item, "dates", years) : "") + "</span></div>";
      if (place) one += '<p class="c-place">' + place + "</p>";
      if (item.rich) {
        // text written with the font / bold / bullet buttons
        if (hasText(item.details)) one += '<div class="c-rich">' + cleanHtml(item.details) + "</div>";
      } else {
        one += paragraph(item.details);
      }
      // the five newer templates put a box around every entry
      html += wrap ? '<div class="c-entry">' + one + "</div>" : one;
    }
    return html;
  }

  // Career Objective, with its fonts, bold, bullets and arrows
  function objectiveHtml() {
    return hasText(data.objective) ? '<div class="c-rich">' + cleanHtml(data.objective) + "</div>" : "";
  }

  // The text of one entry or own section: formatted, or plain from an old CV
  function detailsHtml(item) {
    if (item.rich) return hasText(item.details) ? '<div class="c-rich">' + cleanHtml(item.details) + "</div>" : "";
    return paragraph(item.details);
  }

  function skillList() {
    var parts = data.skills.split(",");
    var clean = [];
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].trim() !== "") clean.push(sv("skills", parts[i].trim()));
    }
    return clean;
  }

  function initials() {
    var words = data.name.trim().split(/\s+/);
    var letters = "";
    for (var i = 0; i < words.length && letters.length < 2; i++) {
      if (words[i]) letters += words[i].charAt(0).toUpperCase();
    }
    return letters;
  }

  /* ----------------------------------------------------------
     4. Draw the CV on the right
     ---------------------------------------------------------- */

  // Builds the CV as HTML in the design of one template
  function buildCV(templateName) {
    if (NEW_TEMPLATES.indexOf(templateName) !== -1) {
      return buildNewCV(templateName);
    }

    var head =
      '<div class="c-name">' + sv("name", data.name || "Your Name") + "</div>" +
      (data.title ? '<div class="c-role">' + sv("title", data.title) + "</div>" : "");

    var contactParts = [];
    if (data.email) contactParts.push(sv("email", data.email));
    if (data.phone) contactParts.push(sv("phone", (data.phoneCode + " " + data.phone).trim()));

    // District, Province, Country become one address line
    var place = addressHtml();
    if (place) contactParts.push(place);
    if (data.link) contactParts.push(sv("link", data.link));

    var contactLine = contactParts.length
      ? '<div class="c-contact">' + contactParts.join(" &middot; ") + "</div>" : "";
    var contactSide = contactParts.length
      ? section("Contact", "<p>" + contactParts.join("<br>") + "</p>") : "";

    var skills = skillList();
    var skillsLine = skills.length ? section("Skills", "<p>" + skills.join(" &middot; ") + "</p>") : "";
    var skillsSide = skills.length ? section("Skills", "<p>" + skills.join("<br>") + "</p>") : "";

    var objective = section("Career Objective", objectiveHtml());
    var education = section("Education", entries(data.education));
    var experience = section("Work Experience", entries(data.experience));
    var projects = section("Projects", entries(data.projects));
    var certifications = section("Certifications", entries(data.certifications));

    // Sections that the person added
    var custom = "";
    for (var i = 0; i < data.custom.length; i++) {
      var extra = data.custom[i];
      if (!extra.title && !detailsHtml(extra)) continue;
      custom += section(extra.title || "New Section", detailsHtml(extra) || "<p></p>",
                        iv(extra, "title", extra.title || "New Section"));
    }

    // The profile photo. Without one, the side-panel templates show the initials.
    var hasPhoto = data.photo !== "";
    var photo = hasPhoto
      ? '<div class="c-photo"><img src="' + esc(data.photo) + '" alt=""></div>'
      : '<div class="c-photo">' + esc(initials()) + "</div>";

    // Name, job title and contact line, with the photo on the right if there is one
    var top = hasPhoto
      ? '<div class="c-top"><div class="c-top-text">' + head + contactLine + "</div>" + photo + "</div>"
      : head + contactLine;

    var rule = '<div class="c-rule"></div>';
    var html;

    if (templateName === "Modern") {
      html =
        '<div class="c-side">' + photo + contactSide + skillsSide + "</div>" +
        '<div class="c-main">' + head + objective + education + experience + projects + certifications + custom + "</div>";
    } else if (templateName === "Creative") {
      html =
        '<div class="c-main">' + head + objective + education + experience + projects + certifications + custom + "</div>" +
        '<div class="c-side">' + photo + contactSide + skillsSide + "</div>";
    } else if (templateName === "Executive") {
      html =
        '<div class="c-band">' + top + "</div>" +
        '<div class="c-body">' + objective + education + experience + skillsLine + projects + certifications + custom + "</div>";
    } else if (templateName === "Elegant") {
      html =
        (hasPhoto ? photo : "") + head + contactLine + rule +
        '<div class="c-cols">' +
          '<div class="c-col">' + objective + education + skillsLine + certifications + "</div>" +
          '<div class="c-col">' + experience + projects + custom + "</div>" +
        "</div>";
    } else if (templateName === "Minimal") {
      html = top + objective + education + experience + skillsLine + projects + certifications + custom;
    } else {
      html = top + rule + objective + education + experience + skillsLine + projects + certifications + custom;
    }

    return html;
  }

  /* ----------------------------------------------------------
     4b. The ten newer templates:
     Timeline, Swiss Grid, Sage Sidebar, Header Band, Mono Index (professional)
     Noir Gold, Vertical Name, Bento Tiles, Orbit, Front Page (creative)
     ---------------------------------------------------------- */
  var NEW_TEMPLATES = [
    "Timeline", "Swiss Grid", "Sage Sidebar", "Header Band", "Mono Index",
    "Noir Gold", "Vertical Name", "Bento Tiles", "Orbit", "Front Page",
    "Sunbeam", "Midnight"
  ];

  // A section with its own box, so each template can style it
  function box(key, title, body, titleHtml) {
    if (!body) return "";
    return '<section class="c-sec c-sec-' + key + '">' +
             '<div class="c-h">' + (titleHtml || esc(title)) + "</div>" +
             '<div class="c-sec-body">' + body + "</div>" +
           "</section>";
  }

  // District, Province, Country as one line, each part in its own style
  function addressHtml() {
    var parts = [];
    if (data.district) parts.push(sv("district", data.district.trim()));
    if (data.province) parts.push(sv("province", data.province.trim()));
    if (data.country) parts.push(sv("country", data.country.trim()));
    return parts.join(", ");
  }

  function buildNewCV(templateName) {
    var name = '<div class="c-name">' + sv("name", data.name || "Your Name") + "</div>";
    var role = data.title ? '<div class="c-role">' + sv("title", data.title) + "</div>" : "";

    // Contact details, each with a label (the Sage Sidebar shows the labels).
    // The values are ready to print, with their styles.
    var contact = [];
    if (data.phone) contact.push(["Phone", sv("phone", (data.phoneCode + " " + data.phone).trim())]);
    if (data.email) contact.push(["Email", sv("email", data.email)]);
    var place = addressHtml();
    if (place) contact.push(["Location", place]);
    if (data.link) contact.push(["Website", sv("link", data.link)]);

    var contactRows = "";
    var contactLabelled = "";
    var contactInline = [];
    for (var c = 0; c < contact.length; c++) {
      contactRows += "<div>" + contact[c][1] + "</div>";
      contactLabelled += '<div><div class="x-label">' + contact[c][0] + "</div><div>" + contact[c][1] + "</div></div>";
      contactInline.push(contact[c][1]);
    }

    var skills = skillList();
    var skillsLine = skills.length ? box("skills", "Skills", "<p>" + skills.join(" &middot; ") + "</p>") : "";
    var skillsChips = skills.length
      ? box("skills", "Skills", '<div class="c-chips"><span>' + skills.join("</span><span>") + "</span></div>") : "";
    var skillsRows = skills.length
      ? box("skills", "Skills", '<div class="c-skill-list"><div>' + skills.join("</div><div>") + "</div></div>") : "";

    var objective = box("objective", "Career Objective", objectiveHtml());
    var education = box("education", "Education", entries(data.education, true));
    var experience = box("exp", "Work Experience", entries(data.experience, true));
    var projects = box("projects", "Projects", entries(data.projects, true));
    var certifications = box("certs", "Certifications", entries(data.certifications, true));

    var custom = "";
    for (var i = 0; i < data.custom.length; i++) {
      var extra = data.custom[i];
      if (!extra.title && !detailsHtml(extra)) continue;
      custom += box("custom", extra.title || "New Section", detailsHtml(extra) || "<p></p>",
                    iv(extra, "title", extra.title || "New Section"));
    }

    var hasPhoto = data.photo !== "";
    var photo = hasPhoto
      ? '<div class="c-photo"><img src="' + esc(data.photo) + '" alt=""></div>'
      : '<div class="c-photo">' + esc(initials()) + "</div>";
    var photoIfAny = hasPhoto ? photo : "";

    if (templateName === "Midnight") {
      // small line icons for the contact rows
      var ICONS = {
        Email: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
        Phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
        Location: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/></svg>',
        Website: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'
      };
      var LABELS = { Email: "Email", Phone: "Phone", Location: "Address", Website: "Website" };
      var contactBlock = "";
      ["Email", "Phone", "Location", "Website"].forEach(function (kind) {
        for (var m = 0; m < contact.length; m++) {
          if (contact[m][0] !== kind) continue;
          contactBlock += '<div class="x-ci">' + ICONS[kind] +
            '<div><div class="x-ci-label">' + LABELS[kind] + '</div><div class="x-ci-value">' + contact[m][1] + "</div></div></div>";
        }
      });

      var photoBlock = hasPhoto
        ? '<div class="x-photo-block"><img src="' + esc(data.photo) + '" alt=""></div>'
        : '<div class="x-photo-block"><span>' + esc(initials()) + "</span></div>";

      return (
        '<div class="x-side">' + photoBlock +
          '<div class="x-side-body">' +
            "<div>" + name + role + '<div class="x-rule"></div></div>' +
            (contactBlock ? box("contact", "Contact", contactBlock) : "") +
            skillsRows + certifications +
          "</div>" +
        "</div>" +
        '<div class="x-main">' +
          box("objective", "Profile", objectiveHtml()) +
          box("exp", "Experience", entries(data.experience, true)) +
          education + projects + custom +
        "</div>"
      );
    }

    if (templateName === "Sunbeam") {
      // initials in the yellow circle, like "A | M"
      var mono = esc(initials()).split("").join("<i></i>");

      var addressLines = "";
      if (data.district) addressLines += "<div>" + sv("district", data.district) + "</div>";
      var regionBits = [];
      if (data.province) regionBits.push(sv("province", data.province));
      if (data.country) regionBits.push(sv("country", data.country));
      if (regionBits.length) addressLines += "<div>" + regionBits.join(", ") + "</div>";

      var contactLines = "";
      if (data.phone) contactLines += "<div>T: " + sv("phone", (data.phoneCode + " " + data.phone).trim()) + "</div>";
      if (data.email) contactLines += "<div>E: " + sv("email", data.email) + "</div>";
      if (data.link) contactLines += "<div>W: " + sv("link", data.link) + "</div>";

      var sideBox =
        (addressLines ? '<div class="x-ci"><b>Address</b>' + addressLines + "</div>" : "") +
        (contactLines ? '<div class="x-ci"><b>Contact</b>' + contactLines + "</div>" : "");

      var profileText = objectiveHtml();

      return (
        '<div class="x-topbar"></div>' +
        '<div class="x-head">' +
          '<div class="x-head-main">' + name + role + '<div class="x-short"></div></div>' +
          (mono ? '<div class="x-mono">' + mono + "</div>" : "") +
        "</div>" +
        '<div class="x-intro">' + photoIfAny +
          '<div class="x-profile">' + (profileText ? '<div class="c-h">Profile</div>' + profileText : "") + "</div>" +
          (sideBox ? '<div class="x-contactbox">' + sideBox + "</div>" : "") +
        "</div>" +
        '<div class="x-cols">' +
          '<div class="x-col x-left">' + education + skillsRows + certifications + custom + "</div>" +
          '<div class="x-col x-right">' + experience + projects + "</div>" +
        "</div>"
      );
    }

    if (templateName === "Timeline") {
      return (
        '<div class="x-head">' + photoIfAny +
          '<div class="x-head-main">' + name + role + "</div>" +
          '<div class="x-contact">' + contactRows + "</div>" +
        "</div>" +
        '<div class="x-cols">' +
          '<div class="x-col x-col-wide">' + objective + experience + projects + custom + "</div>" +
          '<div class="x-col">' + education + skillsChips + certifications + "</div>" +
        "</div>"
      );
    }

    if (templateName === "Swiss Grid") {
      return (
        '<div class="x-head">' +
          '<div class="x-head-main">' + name +
            '<div class="x-sub">' + role + '<div class="x-contact">' + contactInline.join(" &nbsp;/&nbsp; ") + "</div></div>" +
          "</div>" + photoIfAny +
        "</div>" +
        objective + experience + education + skillsLine + projects + certifications + custom
      );
    }

    if (templateName === "Sage Sidebar") {
      return (
        '<div class="x-side">' +
          '<div class="x-side-top">' + photo + name + role + "</div>" +
          '<div class="x-side-body">' +
            (contactLabelled ? box("contact", "Personal Details", '<div class="x-kvs">' + contactLabelled + "</div>") : "") +
            skillsRows + certifications +
          "</div>" +
        "</div>" +
        '<div class="x-main">' + objective + experience + education + projects + custom + "</div>"
      );
    }

    if (templateName === "Header Band") {
      return (
        '<div class="x-band">' +
          '<div class="x-head-main">' + name + role + "</div>" +
          (hasPhoto ? photo : '<div class="x-tag">Curriculum Vitae</div>') +
        "</div>" +
        (contactRows ? '<div class="x-strip">' + contactRows + "</div>" : "") +
        '<div class="x-cols">' +
          '<div class="x-col x-col-wide">' + objective + experience + projects + custom + "</div>" +
          '<div class="x-col">' + education + skillsChips + certifications + "</div>" +
        "</div>"
      );
    }

    var contactTile = contactLabelled
      ? box("contact", "Personal Details", '<div class="x-kvs">' + contactLabelled + "</div>") : "";

    if (templateName === "Noir Gold") {
      return (
        '<div class="x-hero">' +
          '<div class="x-kicker">Curriculum Vitae</div>' + photoIfAny + name + role +
          '<div class="x-rule"></div>' +
          '<div class="x-contact">' + contactRows + "</div>" +
        "</div>" +
        '<div class="x-cols">' +
          '<div class="x-col">' + education + skillsRows + certifications + "</div>" +
          '<div class="x-divider"></div>' +
          '<div class="x-col x-col-wide">' + objective + experience + projects + custom + "</div>" +
        "</div>"
      );
    }

    if (templateName === "Vertical Name") {
      return (
        '<div class="x-band">' + name + "</div>" +
        '<div class="x-main">' +
          '<div class="x-head">' +
            '<div class="x-head-main">' + role + '<div class="x-contact">' + contactRows + "</div></div>" + photoIfAny +
          "</div>" +
          objective +
          '<div class="x-cols">' +
            '<div class="x-col x-col-wide">' + experience + projects + custom + "</div>" +
            '<div class="x-col">' + education + skillsChips + certifications + "</div>" +
          "</div>" +
        "</div>"
      );
    }

    if (templateName === "Bento Tiles") {
      return (
        '<div class="x-col x-col-wide">' +
          '<div class="x-hero">' +
            '<div class="x-head-main"><div class="x-kicker">Curriculum Vitae</div>' + name + role + "</div>" + photoIfAny +
          "</div>" +
          objective + experience + projects + custom +
        "</div>" +
        '<div class="x-col">' + contactTile + skillsChips + education + certifications + "</div>"
      );
    }

    if (templateName === "Orbit") {
      return (
        '<div class="x-orb"></div><div class="x-ring"></div>' +
        '<div class="x-top">' +
          '<div class="x-id">' + name + role + photoIfAny + "</div>" +
          '<div class="x-intro">' +
            '<div class="x-contact">' + contactRows + "</div>" +
            '<div class="x-rule"></div>' + objective +
          "</div>" +
        "</div>" +
        '<div class="x-cols">' +
          '<div class="x-col">' + skillsRows + certifications + "</div>" +
          '<div class="x-col x-col-wide">' + experience + education + projects + custom + "</div>" +
        "</div>"
      );
    }

    if (templateName === "Front Page") {
      // the bar under the name: job title, then contact details without the location
      var barRows = "";
      for (var b = 0; b < contact.length; b++) {
        if (contact[b][0] !== "Location") barRows += "<div>" + contact[b][1] + "</div>";
      }
      var intro = objectiveHtml();
      return (
        '<div class="x-masthead"><div>Curriculum Vitae</div><div>' + place + "</div>" +
          "<div>Edition " + new Date().getFullYear() + "</div></div>" +
        name +
        '<div class="x-bar">' + role + barRows + "</div>" +
        (intro ? box("objective", "Career Objective", photoIfAny + intro) : photoIfAny) +
        '<div class="x-cols">' +
          '<div class="x-col x-col-wide">' + experience + projects + custom + "</div>" +
          '<div class="x-divider"></div>' +
          '<div class="x-col">' + education + skillsRows + certifications + "</div>" +
        "</div>"
      );
    }

    // Mono Index
    return (
      '<div class="x-head">' + photoIfAny +
        '<div class="x-head-main"><div class="x-kicker">// curriculum vitae</div>' + name + role + "</div>" +
        '<div class="x-contact">' + contactRows + "</div>" +
      "</div>" +
      objective + experience + projects +
      '<div class="x-three">' + education + skillsRows + certifications + "</div>" +
      custom
    );
  }

  // The class names that give a template its design, like "thumb t-swiss-grid x-tpl"
  function templateClass(templateName) {
    var cls = "thumb t-" + templateName.toLowerCase().replace(/\s+/g, "-");
    if (NEW_TEMPLATES.indexOf(templateName) !== -1) cls += " x-tpl";
    return cls;
  }

  // Updates the CV on the right
  function renderCV() {
    cvPage.className = templateClass(template);
    cvPage.innerHTML = buildCV(template);
  }

  function chooseTemplate(name) {
    template = name;
    templateSelect.value = name;               // keep the drop-down list in step
    try {
      localStorage.setItem("mycv-template", template);
    } catch (error) {}
    if (findRecord(readCVList())) saveData();    // keep the choice with the saved CV
    renderCV();
  }

  // Make one whole CV page fit in the space on the right,
  // so the person sees it without scrolling
  function fitCV() {
    var byWidth = (stage.clientWidth - 32) / 600;       // the CV page is 600px wide
    var byHeight = (stage.clientHeight - 32) / 848;     // and 848px tall
    var stacked = window.matchMedia("(max-width: 640px)").matches;
    var scale = stacked ? byWidth : Math.min(byWidth, byHeight);
    scale = Math.max(0.3, Math.min(scale, 1.4));
    cvBox.style.setProperty("--s", scale.toFixed(3));
  }

  /* ----------------------------------------------------------
     5. Draw the entry boxes in the form (education, jobs, ...)
     ---------------------------------------------------------- */
  function renderList(listName) {
    var labels = LISTS[listName];
    var holder = editor.querySelector('.entry-list[data-list="' + listName + '"]');
    var list = data[listName];
    var html = "";

    for (var i = 0; i < list.length; i++) {
      var id = listName + "-" + i;
      html += '<div class="entry">';
      html += '<div class="entry-head"><span>' + labels.name + " " + (i + 1) + "</span>" +
              '<button type="button" class="remove-btn" data-remove="' + listName + '" data-index="' + i + '">Remove</button></div>';

      html += field(id + "-title", labels.title, listName, i, "title", list[i].title, false);

      if (labels.start) {
        // Education: school, then Address (city + country), then start year + end year
        html += field(id + "-place", labels.place, listName, i, "place", list[i].place, false);
        html += '<div class="entry-sub">Address</div>';
        html += '<div class="field-row">' +
                  field(id + "-city", labels.city, listName, i, "city", list[i].city, false) +
                  field(id + "-country", labels.country, listName, i, "country", list[i].country, false) +
                "</div>";
        html += '<div class="field-row">' +
                  field(id + "-start", labels.start, listName, i, "start", list[i].start, false) +
                  field(id + "-end", labels.end, listName, i, "end", list[i].end, false) +
                "</div>";
      } else if (labels.startMonth) {
        // Work experience: company + link, then start date and end date
        html += '<div class="field-row">' +
                  field(id + "-place", labels.place, listName, i, "place", list[i].place, false) +
                  field(id + "-link", labels.link, listName, i, "link", list[i].link, false) +
                "</div>";
        html += '<div class="entry-sub">Start date</div>';
        html += '<div class="field-row">' +
                  monthField(id + "-startMonth", labels.startMonth, listName, i, "startMonth", list[i].startMonth, false) +
                  field(id + "-startYear", labels.startYear, listName, i, "startYear", list[i].startYear, false) +
                "</div>";
        html += '<div class="entry-sub">End date</div>';
        html += '<div class="field-row">' +
                  monthField(id + "-endMonth", labels.endMonth, listName, i, "endMonth", list[i].endMonth, true) +
                  field(id + "-endYear", labels.endYear, listName, i, "endYear", list[i].endYear, false) +
                "</div>";
      } else if (labels.place && labels.years) {
        html += '<div class="field-row">' +
                  field(id + "-place", labels.place, listName, i, "place", list[i].place, false) +
                  field(id + "-years", labels.years, listName, i, "years", list[i].years, false) +
                "</div>";
      }
      if (labels.details && labels.rich) {
        html += richField(id + "-details", labels.details, listName, i, "details", list[i].details);
      } else if (labels.details) {
        html += field(id + "-details", labels.details, listName, i, "details", list[i].details, true);
      }
      html += "</div>";
    }
    holder.innerHTML = html;
    paintBoxes();
    updateBar();               // the box being styled may have been replaced
  }

  // One label + one box
  function field(id, label, listName, index, key, value, isLong) {
    var attrs = 'id="' + id + '" data-list="' + listName + '" data-index="' + index + '" data-key="' + key + '"';
    var box = isLong
      ? "<textarea " + attrs + ' rows="3">' + esc(value) + "</textarea>"
      : '<input type="text" ' + attrs + ' value="' + esc(value) + '">';
    return '<div class="field"><label for="' + id + '">' + label + "</label>" + box + "</div>";
  }

  /* ----------------------------------------------------------
     Text box with a toolbar: font, size, bold, italic, underline, bullets
     ---------------------------------------------------------- */
  var FONTS = ["Manrope", "Georgia", "Arial", "Times New Roman", "Courier New"];
  var FONT_NAMES = ["Default", "Georgia", "Arial", "Times New Roman", "Typewriter"];

  function richField(id, label, listName, index, key, value) {
    return '<div class="field">' +
      '<span class="field-label" id="' + id + '-label">' + label + "</span>" +
      '<div class="rich">' +
        '<div class="rich-box" contenteditable="true" role="textbox" aria-multiline="true" aria-labelledby="' + id + '-label" ' +
          'id="' + id + '" data-rich="yes" data-list="' + listName + '" data-index="' + index + '" data-key="' + key + '">' +
          cleanHtml(value) +
        "</div>" +
      "</div></div>";
  }

  // Keeps only the safe tags (bold, italic, underline, lists, font) in the text
  var ALLOWED_TAGS = ["B", "STRONG", "I", "EM", "U", "UL", "OL", "LI", "BR", "DIV", "P", "SPAN", "FONT"];

  function cleanHtml(html) {
    var holder = document.createElement("template");
    holder.innerHTML = html || "";
    cleanNode(holder.content);
    return holder.innerHTML;
  }

  function cleanNode(parent) {
    var children = Array.prototype.slice.call(parent.childNodes);
    for (var i = 0; i < children.length; i++) {
      var node = children[i];
      if (node.nodeType === 3) continue;                       // plain text is fine
      if (node.nodeType !== 1) { parent.removeChild(node); continue; }

      var tag = node.tagName;
      if (tag === "SCRIPT" || tag === "STYLE") { parent.removeChild(node); continue; }

      cleanNode(node);

      if (ALLOWED_TAGS.indexOf(tag) === -1) {
        // not allowed: keep the words, drop the tag
        while (node.firstChild) parent.insertBefore(node.firstChild, node);
        parent.removeChild(node);
        continue;
      }

      // remove every attribute, except a font name or size we offer
      var face = node.getAttribute("face");
      var size = node.getAttribute("size");
      var px = sizeNumber(node.getAttribute("data-px"));
      var arrows = tag === "UL" && node.classList.contains("arrows");
      while (node.attributes.length) node.removeAttribute(node.attributes[0].name);
      if (arrows) node.setAttribute("class", "arrows");     // a list with arrows
      if (tag === "FONT") {
        if (face && FONTS.indexOf(face) !== -1) node.setAttribute("face", face);
        if (px) {
          // a size number from the Size list: the style is made here, from the checked number
          node.setAttribute("data-px", String(px));
          node.setAttribute("style", "font-size:" + px + "px");
        } else if (size === "2" || size === "3" || size === "4" || size === "5") {
          node.setAttribute("size", size);
        }
      }
    }
  }

  // True when the formatted text contains real words
  function hasText(html) {
    var holder = document.createElement("div");
    holder.innerHTML = cleanHtml(html);
    return holder.textContent.trim() !== "";
  }

  // One label + one drop-down list of months.
  // The end month also offers "Present" for a job the person still has.
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function monthField(id, label, listName, index, key, value, withPresent) {
    var options = '<option value="">Month</option>';
    if (withPresent) {
      options += '<option value="Present"' + (value === "Present" ? " selected" : "") + ">Present (still working here)</option>";
    }
    for (var m = 0; m < MONTHS.length; m++) {
      options += '<option value="' + MONTHS[m] + '"' + (value === MONTHS[m] ? " selected" : "") + ">" + MONTHS[m] + "</option>";
    }
    return '<div class="field"><label for="' + id + '">' + label + "</label>" +
           '<select id="' + id + '" data-list="' + listName + '" data-index="' + index + '" data-key="' + key + '">' +
           options + "</select></div>";
  }

  // Put the saved values into the fixed boxes (name, email, objective, ...)
  function fillSimpleFields() {
    var boxes = editor.querySelectorAll("[data-field]");
    for (var i = 0; i < boxes.length; i++) {
      var value = data[boxes[i].getAttribute("data-field")] || "";
      if (boxes[i].hasAttribute("data-rich")) {
        boxes[i].innerHTML = cleanHtml(value);        // a box with the toolbar
      } else {
        boxes[i].value = value;
      }
    }
  }

  // The round photo at the top of Personal Details
  function showPhotoInForm() {
    var preview = document.getElementById("photo-preview");
    if (data.photo) {
      preview.innerHTML = '<img src="' + esc(data.photo) + '" alt="Your profile photo">';
    } else {
      preview.textContent = initials();
    }
    document.getElementById("photo-remove").hidden = !data.photo;
  }

  function renderEverything() {
    showPhotoInForm();
    fillSimpleFields();
    paintBoxes();
    for (var listName in LISTS) renderList(listName);
    renderCV();
  }

  /* ----------------------------------------------------------
     6. React to typing and clicking
     ---------------------------------------------------------- */

  // Typing in any box updates the data and the CV
  editor.addEventListener("input", function (event) {
    var box = event.target;
    if (!box.getAttribute) return;
    var fieldName = box.getAttribute("data-field");
    var listName = box.getAttribute("data-list");
    var isRich = box.hasAttribute("data-rich");

    if (fieldName) {
      data[fieldName] = isRich ? cleanHtml(box.innerHTML) : box.value;
      if (fieldName === "name" && !data.photo) showPhotoInForm();   // update the initials
    } else if (listName) {
      var index = Number(box.getAttribute("data-index"));
      data[listName][index][box.getAttribute("data-key")] = isRich ? cleanHtml(box.innerHTML) : box.value;
    } else {
      return;
    }
    saveData();
    renderCV();
  });

  /* ----------------------------------------------------------
     Toolbar of the formatted text box
     ---------------------------------------------------------- */
  var savedRange = null;      // the words the person last selected in a formatted box

  document.addEventListener("selectionchange", function () {
    var selection = window.getSelection();
    if (!selection.rangeCount) return;
    var node = selection.anchorNode;
    var element = node && (node.nodeType === 1 ? node : node.parentNode);
    if (element && element.closest && element.closest(".rich-box")) {
      savedRange = selection.getRangeAt(0).cloneRange();
    }
  });

  // Clicking a toolbar button must not take the cursor out of the text
  editor.addEventListener("mousedown", function (event) {
    if (event.target.closest(".rich-btn")) event.preventDefault();
  });

  // The list the cursor is in, inside this box
  function listAtCursor(box) {
    var selection = window.getSelection();
    if (!selection.rangeCount) return null;
    var node = selection.anchorNode;
    var element = node && (node.nodeType === 1 ? node : node.parentNode);
    var list = element && element.closest ? element.closest("ul") : null;
    return list && box.contains(list) ? list : null;
  }

  // Bullets and Arrows: the same button again removes the list,
  // the other button switches between dots and arrows
  function toggleList(box, wantArrows) {
    var list = listAtCursor(box);
    if (list) {
      if (list.classList.contains("arrows") === wantArrows) {
        document.execCommand("insertUnorderedList");          // remove the list
      } else {
        list.classList.toggle("arrows", wantArrows);
      }
      return;
    }
    var before = Array.prototype.slice.call(box.querySelectorAll("ul"));
    document.execCommand("insertUnorderedList");
    var made = listAtCursor(box);
    if (!made) {
      // in an empty box the cursor is not inside the new list yet: find it
      var lists = box.querySelectorAll("ul");
      for (var i = 0; i < lists.length; i++) {
        if (before.indexOf(lists[i]) === -1) made = lists[i];
      }
    }
    if (made && wantArrows) made.classList.add("arrows");
  }

  /* ----------------------------------------------------------
     The style toolbar at the top of the form. It works on the box
     the person last clicked in:
     - a long box (Career Objective, What you did, ...): the selected
       words change, and lists with dots or arrows can be made
     - a one-line box (name, email, dates, ...): the whole box changes
     ---------------------------------------------------------- */
  var fmtBar = document.getElementById("fmt-bar");
  var fmtTarget = document.getElementById("fmt-target");
  var activeBox = null;
  var DATE_KEYS = ["years", "start", "end", "startMonth", "startYear", "endMonth", "endYear"];

  // Where the style of a one-line box is kept: { holder, key }
  function styleSlot(el, create) {
    var field = el.getAttribute("data-field");
    if (field) {
      if (field === "phoneCode") field = "phone";
      if (!data.styles) {
        if (!create) return null;
        data.styles = {};
      }
      return { holder: data.styles, key: field };
    }
    var listName = el.getAttribute("data-list");
    if (!listName || !data[listName]) return null;
    var item = data[listName][Number(el.getAttribute("data-index"))];
    if (!item) return null;
    var key = el.getAttribute("data-key");
    if (DATE_KEYS.indexOf(key) !== -1) key = "dates";      // all date boxes share one style
    if (!item.styles) {
      if (!create) return null;
      item.styles = {};
    }
    return { holder: item.styles, key: key };
  }

  function styleOf(el) {
    var slot = styleSlot(el, false);
    return slot ? slot.holder[slot.key] : null;
  }

  // Shows a one-line box in its chosen style
  function paintBox(el) {
    var st = styleOf(el) || {};
    el.style.fontFamily = st.font && FONT_STACKS[st.font] ? FONT_STACKS[st.font] : "";
    el.style.fontSize = sizeCss(st);
    el.style.fontWeight = st.b ? "700" : "";
    el.style.fontStyle = st.i ? "italic" : "";
    el.style.textDecoration = st.u ? "underline" : "";
  }

  function paintBoxes() {
    var boxes = editor.querySelectorAll(
      "input[data-field], input[data-list], select[data-field], select[data-list]");
    for (var i = 0; i < boxes.length; i++) paintBox(boxes[i]);
  }

  function isStylable(el) {
    if (!el || !el.matches) return false;
    if (el.closest("#fmt-bar")) return false;
    return el.matches(".rich-box, input[data-field], input[data-list], select[data-field], select[data-list]");
  }

  function boxLabel(el) {
    var label = el.id ? editor.querySelector('label[for="' + el.id + '"]') : null;
    if (!label && el.id) label = document.getElementById(el.id + "-label");
    if (label) return label.textContent.trim();
    return el.getAttribute("aria-label") || "this box";
  }

  // Updates the toolbar: which box it works on, and which buttons are on
  function updateBar() {
    var ready = activeBox && document.contains(activeBox);
    var isRich = ready && activeBox.classList.contains("rich-box");
    if (!ready) {
      activeBox = null;
      fmtTarget.textContent = "Click in any box below, then choose a style.";
    } else if (isRich) {
      fmtTarget.innerHTML = "Styling <b></b>: select words first, then choose a style.";
      fmtTarget.querySelector("b").textContent = boxLabel(activeBox);
    } else {
      fmtTarget.innerHTML = "Styling <b></b>: the whole box changes.";
      fmtTarget.querySelector("b").textContent = boxLabel(activeBox);
    }

    var st = ready && !isRich ? (styleOf(activeBox) || {}) : {};
    var buttons = fmtBar.querySelectorAll(".rich-btn");
    for (var i = 0; i < buttons.length; i++) {
      var cmd = buttons[i].getAttribute("data-cmd");
      var isList = cmd === "bulletList" || cmd === "arrowList";
      buttons[i].disabled = !ready || (isList && !isRich);
      var on = false;
      if (ready && !isRich) {
        on = (cmd === "bold" && st.b) || (cmd === "italic" && st.i) || (cmd === "underline" && st.u);
      } else if (isRich && !isList) {
        try { on = document.queryCommandState(cmd); } catch (error) { on = false; }
      }
      buttons[i].classList.toggle("is-on", !!on);
      buttons[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    var lists = fmtBar.querySelectorAll(".rich-select");
    for (var k = 0; k < lists.length; k++) lists[k].disabled = !ready;

    // Show the font and size of the box (or of the selected words)
    var font = "inherit";
    var size = "auto";
    if (ready && !isRich) {
      if (st.font) font = st.font;
      if (sizeNumber(st.px)) size = String(st.px);
    } else if (isRich) {
      font = currentRichFont();
      size = currentRichSize();
    }
    document.getElementById("fmt-font").value = font;
    document.getElementById("fmt-size").value = size;
  }

  // The font of the words at the cursor in a long box: one we offer, or the template font
  function currentRichFont() {
    var node = window.getSelection().anchorNode;
    var element = node && (node.nodeType === 1 ? node : node.parentNode);
    var font = element && element.closest ? element.closest("font[face]") : null;
    if (font && activeBox.contains(font) && FONT_STACKS[font.getAttribute("face")]) return font.getAttribute("face");
    return "inherit";
  }

  function currentRichSize() {
    var node = window.getSelection().anchorNode;
    var element = node && (node.nodeType === 1 ? node : node.parentNode);
    var font = element && element.closest ? element.closest("font[data-px]") : null;
    if (font && activeBox.contains(font) && sizeNumber(font.getAttribute("data-px"))) return font.getAttribute("data-px");
    return "auto";
  }

  // Sets a size number (or Auto) on the selected words of a long box.
  // The browser only knows sizes 1 to 7, so it marks the words with size 7,
  // and then that mark is turned into the chosen number.
  function setRichSize(box, value) {
    var px = sizeNumber(value);
    document.execCommand("fontSize", false, "7");
    var marked = box.querySelectorAll('font[size="7"]');
    for (var i = 0; i < marked.length; i++) {
      // sizes chosen earlier inside these words give way to the new one
      var inner = marked[i].querySelectorAll("font[data-px], font[size]");
      for (var k = 0; k < inner.length; k++) {
        inner[k].removeAttribute("data-px");
        inner[k].removeAttribute("size");
        inner[k].removeAttribute("style");
      }
      marked[i].removeAttribute("size");
      if (px) {
        marked[i].setAttribute("data-px", String(px));
        marked[i].style.fontSize = px + "px";
      }
    }
  }

  editor.addEventListener("focusin", function (event) {
    if (isStylable(event.target)) {
      activeBox = event.target;
      updateBar();
    }
  });

  document.addEventListener("selectionchange", function () {
    if (activeBox && activeBox.classList.contains("rich-box") && document.activeElement === activeBox) updateBar();
  });

  // Changes the style of a whole one-line box
  function styleWholeBox(el, command, value) {
    var slot = styleSlot(el, true);
    if (!slot) return;
    var st = slot.holder[slot.key] || {};
    if (command === "bold") st.b = !st.b;
    else if (command === "italic") st.i = !st.i;
    else if (command === "underline") st.u = !st.u;
    else if (command === "fontName") {
      if (FONT_STACKS[value]) st.font = value; else delete st.font;
    } else if (command === "fontSize") {
      delete st.size;                            // forget an older word size
      if (sizeNumber(value)) st.px = sizeNumber(value); else delete st.px;
    } else return;

    ["b", "i", "u"].forEach(function (k) { if (!st[k]) delete st[k]; });
    if (Object.keys(st).length) slot.holder[slot.key] = st;
    else delete slot.holder[slot.key];

    paintBoxes();
    saveData();
    renderCV();
  }

  // Runs one toolbar command on the active box
  function runRichCommand(command, value) {
    var box = activeBox;
    if (!box || !document.contains(box)) return;

    if (!box.classList.contains("rich-box")) {
      styleWholeBox(box, command, value);
      box.focus();
      updateBar();
      return;
    }

    box.focus();
    if (savedRange && box.contains(savedRange.commonAncestorContainer)) {
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(savedRange);
    }
    try {
      document.execCommand("styleWithCSS", false, false);
      if (command === "bulletList" || command === "arrowList") {
        toggleList(box, command === "arrowList");
      } else {
        if (command === "fontSize") setRichSize(box, value);
        else document.execCommand(command, false, value || null);
      }
    } catch (error) {
      // This browser does not support the command. The text stays as it is.
    }
    // Save the text: Career Objective, or one entry of a list
    if (box.getAttribute("data-field")) {
      data[box.getAttribute("data-field")] = cleanHtml(box.innerHTML);
    } else {
      var index = Number(box.getAttribute("data-index"));
      data[box.getAttribute("data-list")][index][box.getAttribute("data-key")] = cleanHtml(box.innerHTML);
    }
    saveData();
    renderCV();
    updateBar();
  }

  // Font and size lists
  editor.addEventListener("change", function (event) {
    var list = event.target;
    var command = list.getAttribute && list.getAttribute("data-rich-cmd");
    if (!command) return;
    runRichCommand(command, list.value);       // the list keeps showing the chosen name
  });

  editor.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) return;

    // B / I / U / Bullets / Arrows buttons
    if (button.getAttribute("data-cmd")) {
      runRichCommand(button.getAttribute("data-cmd"));
      return;
    }

    // "+ Add ..." buttons, including "+ Add Section"
    var addTo = button.getAttribute("data-add");
    if (addTo) {
      data[addTo].push({ title: "", place: "", years: "", details: "", city: "", country: "", start: "", end: "",
        link: "", startMonth: "", startYear: "", endMonth: "", endYear: "",
        rich: LISTS[addTo].rich === true
      });
      renderList(addTo);
      saveData();
      renderCV();
      // Put the cursor in the new entry's first box
      var newBox = document.getElementById(addTo + "-" + (data[addTo].length - 1) + "-title");
      if (newBox) newBox.focus();
      return;
    }

    // "Remove" buttons
    var removeFrom = button.getAttribute("data-remove");
    if (removeFrom) {
      data[removeFrom].splice(Number(button.getAttribute("data-index")), 1);
      renderList(removeFrom);
      saveData();
      renderCV();
      return;
    }

    // "Remove photo"
    if (button.id === "photo-remove") {
      data.photo = "";
      photoInput.value = "";
      saveData();
      showPhotoInForm();
      renderCV();
      return;
    }

    // "Clear all fields"
    if (button.id === "clear-btn") {
      data = emptyData();
      saveData();
      renderEverything();
    }
  });

  /* ----------------------------------------------------------
     6b. Profile photo
     The person picks a picture. It is cut to a square and made
     small (320 x 320) so it loads fast and can be saved.
     ---------------------------------------------------------- */
  var photoInput = document.getElementById("photo-input");
  var photoMessage = document.getElementById("photo-message");

  photoInput.addEventListener("change", function () {
    var file = photoInput.files[0];
    if (!file) return;

    photoMessage.className = "form-message";
    if (file.type.indexOf("image/") !== 0) {
      photoMessage.textContent = "That file is not a picture. Please choose a JPG or PNG photo.";
      photoMessage.className = "form-message error";
      return;
    }

    var reader = new FileReader();
    reader.onload = function () {
      var image = new Image();
      image.onload = function () {
        // Cut the middle square out of the picture
        var side = Math.min(image.width, image.height);
        var canvas = document.createElement("canvas");
        canvas.width = 320;
        canvas.height = 320;
        canvas.getContext("2d").drawImage(
          image,
          (image.width - side) / 2, (image.height - side) / 2, side, side,
          0, 0, 320, 320
        );
        data.photo = canvas.toDataURL("image/jpeg", 0.85);
        saveData();
        showPhotoInForm();
        renderCV();
      };
      image.onerror = function () {
        photoMessage.textContent = "This picture could not be opened. Please try another photo.";
        photoMessage.className = "form-message error";
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  // Changing the template with the drop-down list
  templateSelect.addEventListener("change", function () {
    chooseTemplate(templateSelect.value);
  });

  // 7. Download button: opens the print window, where the person
  //    chooses "Save as PDF". Only the CV is printed (see style.css).
  function downloadCV() {
    var oldTitle = document.title;
    document.title = (data.name.trim() || "My") + " CV";   // becomes the file name
    window.print();
    document.title = oldTitle;
  }

  document.getElementById("download-btn").addEventListener("click", downloadCV);

  // 8. Save CV buttons (top bar and bottom of the form):
  //    put the CV in the My CVs folder and show a short message.
  var toast = document.getElementById("toast");
  var toastTimer = null;

  function showToast(text) {
    document.getElementById("toast-text").textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.hidden = true;
    }, 6000);
  }

  document.addEventListener("click", function (event) {
    if (!event.target.closest("[data-save]")) return;
    saveData();
    if (findRecord(readCVList())) {
      showToast("Your CV is saved in My CVs.");
    } else {
      showToast("Your CV could not be saved in this browser.");
    }
  });

  window.addEventListener("resize", fitCV);
  if (window.ResizeObserver) {
    new ResizeObserver(fitCV).observe(stage);          // also when the side panel changes size
  }

  // The Size list: Auto, then every number from 1 to 100
  (function fillSizeList() {
    var list = document.getElementById("fmt-size");
    for (var n = 1; n <= MAX_SIZE; n++) {
      var option = document.createElement("option");
      option.value = String(n);
      option.textContent = String(n);
      list.appendChild(option);
    }
  })();

  // Start
  renderEverything();
  updateBar();
  fitCV();

  // Opened with the Download button on the My CVs page (create.html#download):
  // start the download once the page and its fonts are ready.
  if (window.location.hash === "#download") {
    try {
      history.replaceState(null, "", window.location.pathname);
    } catch (error) {}
    var startDownload = function () {
      setTimeout(downloadCV, 400);
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(startDownload);
    } else {
      startDownload();
    }
  }
});
