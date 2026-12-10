<div align="center">

<img src="assets/logos/hue.jpeg" alt="Horus University Egypt" width="160">

# Advanced System for Drone Detection, Tracking & Neutralization

**An optical-primary, edge-AI counter-UAS architecture, validated in software- and hardware-in-the-loop simulation.**

Graduation Project 2026 · Faculty of Engineering · Horus University Egypt

[![CI](https://github.com/islam-8/graduation-project/actions/workflows/ci.yml/badge.svg)](https://github.com/islam-8/graduation-project/actions/workflows/ci.yml)
![Validation mAP@50](https://img.shields.io/badge/validation%20mAP%4050-0.888-C8A942)
![HIL loop latency](https://img.shields.io/badge/HIL%20loop%20latency-139%20ms-2ECC71)
[![Published](https://img.shields.io/badge/Published-HUJE%20%C2%B7%20ISSN%203062--4991-071229)](https://huje.journals.ekb.eg/article_508720.html)
![NRSC 2026](https://img.shields.io/badge/NRSC%202026-5th%20Place%20Best%20Poster-C8A942)

[Project site](https://islam-8.github.io/graduation-project/) · [Published review](https://huje.journals.ekb.eg/article_508720.html) · [Monograph (PDF)](Book.pdf) · [Demo video](assets/components/Video.mp4) · [Portfolio](https://islam-8.github.io/portfolio/)

</div>

---

> **Where the project stands.** Phase I (optical detection, tracking and alerting) has been validated in
> software-in-the-loop (SITL) and hardware-in-the-loop (HIL) **laboratory simulation**. Outdoor field trials
> have not been carried out yet, so every figure below is a laboratory result, not field performance.
> This repository contains the project website, the monograph and the published review; the runtime pipeline
> source is not published here.

## Contents

[About](#about) · [Key results](#key-results) · [Architecture](#system-architecture) · [Hardware](#hardware) · [Scope and limitations](#scope-and-limitations) · [Repository](#repository) · [Getting started](#getting-started) · [Roadmap](#roadmap) · [Team](#team) · [Publications and recognition](#publications-and-recognition) · [Cite](#cite) · [Regulatory note](#regulatory-note) · [Contact](#contact)

## About

Air-defence radar was designed around large, fast targets. Small commercial drones are the opposite case:
a radar cross-section (RCS) below 0.01 m², low speed, and the ability to hover, which moves their echo into
the Doppler notch of moving-target filters. Because the maximum detection range of a given radar scales with
the fourth root of RCS, going from 5 m² to 0.01 m² (500× smaller) shortens that range to about a fifth.
The published review calls this mismatch the **granularity gap**.

The project answers it with an optical-primary architecture: a PTZ camera feeds an INT8-quantised YOLOv8
detector on a Raspberry Pi 5, a Kalman filter smooths the track, a proportional controller steers the camera
through its ISAPI interface, and operators are informed through a local tactical dashboard and a Telegram bot.
RF spectrum monitoring is planned as the second, complementary layer (Phase II).

## Key results

| Metric | Value | Basis |
|---|---|---|
| Detection accuracy | mAP@50 = **0.888** | Simulated training and validation phase on a custom, augmented micro-drone dataset; plateau reached at epoch 8 |
| End-to-end loop latency | **139 ms** | HIL profiling under maximum simulated load: 42 ms acquisition + 31 ms INT8 inference + 66 ms EKF and actuation; below the 200 ms stability limit used in the monograph |
| Alert cool-downs | 5 s / 15 s / 30 s | Design parameters: critical / warning / info (monograph §4.4.2) |
| Systematic review | 50 studies, 2018–2025 | PRISMA screening 120 → 95 → 60 → 50; published in HUJE, 2026 |

## System architecture

```mermaid
flowchart LR
    A["PTZ camera<br/>RTSP stream"] --> B["Frame buffer<br/>newest frame only"]
    B --> C["YOLOv8 INT8<br/>detection"]
    C --> D["Kalman filter<br/>track state"]
    D --> E["Proportional PTZ control<br/>ISAPI commands"]
    C --> F["Alert manager<br/>cool-down matrix"]
    F --> G["Telegram bot"]
    D --> H["Flask + Socket.IO<br/>tactical dashboard"]
```

Design choices described in the monograph (chapter 4):

- **Fresh frames only.** The OpenCV capture buffer is limited to one frame, so inference never works on stale video.
- **Shared state behind a lock.** Detection, motor control and telemetry threads exchange data through one mutex-protected `SystemState`.
- **Closed-loop camera control.** A proportional controller maps pixel error to pan/tilt velocity; when a target passes behind the sensor (error > 90°) the head takes the shortest path instead of unwinding.
- **Alert hygiene.** Severity-based cool-downs keep a drone swarm from flooding the operator channel.
- **Self-checks and recovery.** Pre-flight configuration validation (camera reachable, GPIO pins not overlapping, model files intact), a thermal watchdog (alert near 90 °C) and a thread watchdog that restarts crashed modules.
- **Traceability.** Detections, tracks and RF events are logged to CSV, JSONL and SQLite for after-action review.

## Hardware

| Component | Role |
|---|---|
| Raspberry Pi 5 | Edge node: inference, tracking, control, dashboard |
| Hikvision DS-2DE4225IW PTZ dome camera | Optical sensor: 25× zoom, low-light capable; commanded through ISAPI |
| HTOOL SA-6G spectrum analyser and omni antenna | RF monitoring (Phase II; correlation with optical tracks is not validated yet) |
| L-bracket (SolidWorks) on a Kingjoy tripod | Mechanical mount for the optical and RF payload |
| LiFePO₄ battery | Autonomous power |
| LCD screen | Local operator interface |

RF neutralisation is described in the monograph, is not evaluated in any result above, and is subject to the licensing
conditions in the [regulatory note](#regulatory-note).

## Scope and limitations

- Results come from SITL/HIL laboratory work. Detection range, false-alarm rate and end-to-end latency in the field are still to be measured.
- A throughput of 30 FPS is a design target of the monograph, not a measured result.
- The radar-versus-optical comparison on the project site is a conceptual illustration based on the reviewed literature, not measured data.
- RF correlation (Phase II) has not been validated.
- The pipeline source code is not part of this repository.

## Repository

```
graduation-project/
├── index.html            Project website (English / Arabic, RTL layout)
├── Book.pdf              Graduation monograph
├── Manuscript.pdf        Published review (HUJE, 2026)
├── CITATION.cff          Citation metadata
├── assets/               CSS, JavaScript, photos, logos, CAD renders, demo video
├── worker/               Cloudflare Worker that relays the contact form (keeps the secret server-side)
├── tests/                Site checks and Worker tests
└── .github/              CI workflow and Dependabot configuration
```

The site is static HTML, CSS and vanilla JavaScript with [Swiper](https://swiperjs.com/), [AOS](https://michalsnik.github.io/aos/)
and [GLightbox](https://biati-digital.github.io/glightbox/); there is no build step. Its *Live Demo* page is a
self-contained canvas simulation of the detection-to-alert flow, not live data.

## Getting started

```bash
git clone https://github.com/islam-8/graduation-project.git
cd graduation-project
python3 -m http.server 8080      # then open http://localhost:8080
```

Run the checks (the same ones CI runs):

```bash
python3 tests/check_site.py      # broken local references and committed secrets
node --check assets/js/app.js    # script syntax
node --test tests/*.test.mjs     # contact-form Worker
```

**Contact form.** No credentials are stored in the site. With `CONTACT_ENDPOINT` empty (the default) the form opens the
visitor's mail client with a pre-filled message. To receive messages in Telegram instead, deploy the Worker in
[`worker/`](worker/README.md) and set `CONTACT_ENDPOINT` in `assets/js/app.js`.

## Roadmap

- [x] Phase I: optical detection, tracking, alerting, dashboard and watchdogs, validated in SITL/HIL
- [x] Systematic review published (HUJE, 2026)
- [ ] Outdoor field trials with the required permits: detection range, false-alarm rate, latency in the field
- [ ] Publish the reference pipeline with its tests
- [ ] Phase II: RF spectrum correlation (SA-6G driver integration, RF-cued camera slewing)
- [ ] RF mitigation study, only inside a licensed and controlled environment
- [ ] Cyber-physical UTM integration, as proposed in the published review

## Team

**Supervisory committee**

| Name | Role |
|---|---|
| Prof. Dr. Amr Hussein Hussein Abdullah | Principal supervisor · Vice Dean, Community Affairs |
| Assoc. Prof. Dr. Mervat Mohamed Hassan Elseddek | Co-supervisor · IEEE Senior Member |
| Assis. Dr. Rania Hamdy El-Abd | Co-supervisor |

**Engineering team, class of 2026**

| Name | Role |
|---|---|
| [Islam Emad Ahmed Ismail](https://islam-8.github.io/portfolio/) | Corresponding author of the published review |
| Abdelaziz Eltohami Mohamed | Hardware engineering |
| Rafeek Marzouk El-Fauomy | RF and signal processing |
| Rawan Mohammed Elbialy | Data collection and validation |
| Sagy Shawky Abo El-Naga | Control systems and testing |
| Islam Hesham Hamed | Software and system integration |

Contribution details are on the [Team page](https://islam-8.github.io/graduation-project/#team) of the project site.

## Publications and recognition

- **Published review:** [*Bridging the Granularity Gap: A Systematic Review of Multi-Spectral C-UAS Architectures*](https://huje.journals.ekb.eg/article_508720.html), Horus University Journal of Engineering (HUJE), ISSN 3062-4991, 2026.
- **Conference poster:** 5th place, Best Poster, 43rd National Radio Science Conference (NRSC 2026), on advanced C-UAS architectures and RF spectrum detection frameworks.
- **Conference participation:** 6th International Conference on Communications (ITC-Egypt 2026), 27–30 July 2026, New Administrative Capital.
- **Support:** Academy of Scientific Research and Technology (ASRT) Bedayti programme; Ministry of Higher Education Innovators Support Fund (ISF); Horus University Egypt.

## Cite

GitHub's **Cite this repository** button reads [`CITATION.cff`](CITATION.cff). The preferred citation is the published review.

## Regulatory note

Radiating a jamming signal requires authorisation from the competent authorities. Under Egypt's Telecommunications Regulation Law No. 10 of 2003,
using a frequency or radio equipment needs a National Telecommunication Regulatory Authority (NTRA) licence (articles 51 and 52),
and deliberately interfering with radio waves assigned to others is an offence (article 78). Flying UAS during trials also
requires the permits provided for in Law No. 216 of 2017. Nothing in this repository is legal advice.

## License

This is a team project carried out under a university programme, so no open-source licence is attached and all rights are
reserved. Please get in touch before reusing the material.

The published paper discloses that generative-AI tools were used only for language proofreading and template formatting,
and not to produce its analytical findings.

## Contact

**Islam Emad Ahmed Ismail** · eesllm@icloud.com · [Portfolio](https://islam-8.github.io/portfolio/) · [GitHub](https://github.com/islam-8) · [ORCID](https://orcid.org/0009-0002-2829-4912)

**Faculty of Engineering, Horus University Egypt** · International Coastal Road, New Damietta, Damietta Governorate, Egypt · [eng.horus.edu.eg](https://eng.horus.edu.eg)

<div align="center">

© 2026 Horus University Egypt · Faculty of Engineering

</div>
