import os

with open("style.css", "r", encoding="utf-8") as f:
    lines = f.readlines()

top_part = "".join(lines[:280])

new_css = """
/* --- NEW SIMULATION PAGE STYLES --- */
.sim-page {
    background-color: #7b6add;
    padding: 2rem;
    min-height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.sim-dashboard {
    display: grid;
    grid-template-columns: 280px 1fr 320px;
    gap: 1.5rem;
    width: 100%;
    max-width: 1600px;
    height: 85vh;
}

.card-white {
    background: #ffffff;
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.15);
    color: #333;
}

.panel-title {
    font-size: 1.2rem;
    color: #5b6ed1;
    margin-bottom: 1.2rem;
    font-weight: 700;
}

/* Left Panel Controls */
.sim-controls-panel {
    padding: 1.5rem;
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
}

.control-group {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.toggle-group {
    flex-direction: row;
    border: 1px solid #dcdcdc;
    border-radius: 8px;
    padding: 0;
    overflow: hidden;
}

.btn-toggle {
    flex: 1;
    border: none;
    background: #fff;
    padding: 0.8rem;
    font-weight: 600;
    color: #666;
    cursor: pointer;
    transition: all 0.2s;
}

.btn-toggle.active {
    background: #6e84ed;
    color: white;
}

.action-buttons {
    gap: 0.8rem;
}

.btn-action {
    border: none;
    padding: 0.8rem;
    border-radius: 8px;
    color: white;
    font-weight: bold;
    font-size: 1rem;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    transition: opacity 0.2s;
}

.btn-action:hover { opacity: 0.9; }
.btn-action:disabled { opacity: 0.5; cursor: not-allowed; }

.btn-light-blue { background: #aebbf4; color: #fff;}
.btn-green { background: #4fc07b; }
.btn-orange { background: #f28b46; }

.input-group label {
    font-size: 0.9rem;
    color: #666;
    font-weight: 600;
}

.form-select, input[type="range"] {
    width: 100%;
    padding: 0.6rem;
    border: 1px solid #ddd;
    border-radius: 6px;
    font-family: inherit;
    color: #333;
}

.speed-label {
    text-align: center;
    font-size: 0.9rem;
    color: #5b6ed1;
    font-weight: bold;
}

.radio-group {
    background: #f6f8fb;
    padding: 1rem;
    border-radius: 8px;
    gap: 0.8rem;
}

.radio-label {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 0.9rem;
    cursor: pointer;
    color: #555;
}

/* Center Panel Graph */
.sim-graph-panel {
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
}

.graph-header {
    display: flex;
    justify-content: flex-end;
    padding: 1.5rem;
}

.time-display {
    color: #6e84ed;
    font-weight: bold;
    font-size: 1rem;
}

.graph-container-inner {
    flex: 1;
    position: relative;
}

#arrows-svg {
    position: absolute;
    top: 0; left: 0; width: 100%; height: 100%;
    z-index: 1; pointer-events: none;
}

/* Right Panel Status & Logs */
.sim-status-panel {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}

.status-card, .conditions-card, .log-card {
    padding: 1.5rem;
}

.status-box {
    background: #f0f4ff;
    padding: 1rem;
    border-radius: 6px;
    color: #6e84ed;
    font-weight: bold;
    font-size: 0.95rem;
}

.condition-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
}

.checkbox-label {
    display: flex;
    align-items: flex-start;
    gap: 0.8rem;
}

.checkbox-label input {
    margin-top: 0.2rem;
}

.cond-text {
    display: flex;
    flex-direction: column;
    font-size: 0.85rem;
    color: #888;
}

.cond-text strong {
    color: #444;
    font-size: 0.95rem;
    margin-bottom: 0.2rem;
}

.log-container {
    height: calc(100% - 3rem);
    min-height: 150px;
    overflow-y: auto;
    background: #fafbfa;
    border-radius: 6px;
    border: 1px solid #eee;
}

#event-log {
    list-style: none;
    font-size: 0.85rem;
    padding: 0.5rem;
}

#event-log li {
    padding: 0.6rem;
    border-bottom: 1px solid #f0f0f0;
    color: #666;
}
#event-log li:last-child {
    border-bottom: none;
}

/* Nodes and Edges overrides */
.sim-page .node {
    position: absolute;
    display: flex;
    justify-content: center;
    align-items: center;
    font-weight: 700;
    font-size: 0.9rem;
    z-index: 2;
    transition: all 0.3s ease;
    transform: translate(-50%, -50%);
}

.sim-page .process {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: #f28b46;
    color: white;
    border: none;
    box-shadow: none;
}

.sim-page .resource {
    width: 35px;
    height: 35px;
    background: #eb7c9a;
    color: black;
    border: 1px solid #333;
    box-shadow: none;
    border-radius: 0;
    position: relative;
}

.sim-page .resource::before {
    content: '';
    position: absolute;
    top: 0; left: 0; width: 100%; height: 100%;
    background: linear-gradient(to top right, transparent 48%, #333 49%, #333 51%, transparent 52%);
    z-index: -1;
}

.sim-page .resource::after { display: none; }

.sim-page path {
    fill: none;
    stroke-width: 1.5;
    transition: all 0.3s ease;
}

.sim-page path.request {
    stroke: #4ec970; /* Green for requests or allocation, wait! Image has green for allocation */
    stroke-dasharray: none;
    animation: none;
    marker-end: url(#arrow-request);
}

.sim-page path.allocation {
    stroke: #e69138; /* Orange for allocation? Wait, image shows green edges from R to P and orange from P to R ? Actually wait. Let's look at the image.
    Image shows: green edges from Resource to Process (Allocation).
    Orange edges from Process to Resource (Request).
    Let's fix this */
    filter: none;
    marker-end: url(#arrow-allocation);
}

.sim-page path.request {
    stroke: #e69138;
}

.sim-page path.allocation {
    stroke: #4fc07b;
}

.sim-page path.deadlock-edge {
    stroke: #ff0044;
    stroke-width: 2.5;
}
"""

bottom_part = "".join(lines[508:])

with open("style.css", "w", encoding="utf-8") as f:
    f.write(top_part + "\n" + new_css + "\n" + bottom_part)
print("Updated style.css")
