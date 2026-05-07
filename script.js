document.addEventListener('DOMContentLoaded', () => {
    
    // --- State Variables ---
    let nodes = {};
    let steps = [];
    let currentStep = 0;
    let edges = []; // { id, from, to, type: 'request' | 'allocation' | 'deadlock-edge' }
    let simInterval = null;
    let simTime = 0;
    let isRunning = false;
    
    // --- DOM Elements ---
    const graphContainer = document.getElementById('graph-container');
    const svgContainer = document.getElementById('arrows-svg');
    const eventLog = document.getElementById('event-log');
    
    const btnStart = document.getElementById('btn-start');
    const btnPause = document.getElementById('btn-pause');
    const btnReset = document.getElementById('btn-reset');
    
    const simTimeHeader = document.getElementById('sim-time-header');
    const simTimeStatus = document.getElementById('sim-time-status');
    const speedSlider = document.getElementById('sim-speed');
    const speedLabel = document.getElementById('speed-label-text');
    
    const numProcessesSelect = document.getElementById('num-processes');
    const numResourcesSelect = document.getElementById('num-resources');
    
    // Toggle buttons and radio container
    const btnAllCond = document.getElementById('btn-all-cond');
    const btnIndiv = document.getElementById('btn-indiv');
    const radioGroupContainer = document.querySelector('.radio-group');
    
    // Checkboxes
    const condMutex = document.getElementById('cond-mutex');
    const condHoldWait = document.getElementById('cond-holdwait');
    const condNoPreempt = document.getElementById('cond-nopreempt');
    const condCircular = document.getElementById('cond-circular');

    // Setup SVG Markers (Arrowheads)
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    
    const createMarker = (id, color) => {
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
        marker.setAttribute('id', id);
        marker.setAttribute('viewBox', '0 0 10 10');
        marker.setAttribute('refX', '30'); // offset for node radius (20px) + marker
        marker.setAttribute('refY', '5');
        marker.setAttribute('markerWidth', '10');
        marker.setAttribute('markerHeight', '10');
        marker.setAttribute('markerUnits', 'userSpaceOnUse');
        marker.setAttribute('orient', 'auto-start-reverse');
        
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', 'M 0 0 L 10 5 L 0 10 z');
        path.setAttribute('fill', color);
        path.style.fill = color;
        path.style.stroke = 'none';
        marker.appendChild(path);
        return marker;
    };

    defs.appendChild(createMarker('arrow-request', '#e69138')); // Orange for request
    defs.appendChild(createMarker('arrow-allocation', '#4fc07b')); // Green for allocation
    defs.appendChild(createMarker('arrow-deadlock', '#ff0044')); // Red for deadlock
    svgContainer.appendChild(defs);

    // --- Graph Generation Logic ---
    function generateNodes() {
        nodes = {};
        const pCount = parseInt(numProcessesSelect.value);
        const rCount = parseInt(numResourcesSelect.value);

        // Layout processes top row (y=25%), resources bottom row (y=75%)
        // Distribute them evenly horizontally.
        const pSpacing = 100 / (pCount + 1);
        for (let i = 0; i < pCount; i++) {
            const id = `P${i}`;
            nodes[id] = { id, type: 'process', label: id, x: pSpacing * (i + 1), y: 25 };
        }

        const rSpacing = 100 / (rCount + 1);
        for (let i = 0; i < rCount; i++) {
            const id = `R${i}`;
            nodes[id] = { id, type: 'resource', label: id, x: rSpacing * (i + 1), y: 75 };
        }
    }

    function generateSimulationSteps() {
        steps = [];
        const pCount = parseInt(numProcessesSelect.value);
        const rCount = parseInt(numResourcesSelect.value);
        
        const currentModeRadios = document.querySelectorAll('input[name="mode"]');
        const modeInput = Array.from(currentModeRadios).find(r => r.checked);
        const mode = modeInput ? modeInput.value : 'deadlock';

        steps.push({ type: 'log', msg: `Simulation started in ${mode} mode.` });

        if (mode === 'deadlock') {
            // Deadlock Mode: Create a circular wait.
            const minCount = Math.min(pCount, rCount);
            
            // Initial allocations
            for (let i = 0; i < minCount; i++) {
                const p = `P${i}`;
                const r = `R${i}`;
                steps.push({ type: 'request', from: p, to: r, msg: `${p} requests ${r}` });
                steps.push({ type: 'allocate', from: r, to: p, msg: `${r} allocated to ${p}` });
            }
            
            // Create circular wait: each process requests the next resource
            for (let i = 0; i < minCount; i++) {
                const p = `P${i}`;
                const rNext = `R${(i + 1) % minCount}`;
                steps.push({ type: 'request', from: p, to: rNext, msg: `${p} requests ${rNext}` });
            }
            
            if (minCount > 1) {
                steps.push({ type: 'deadlock', msg: "DEADLOCK! Circular Wait detected." });
            } else {
                steps.push({ type: 'log', msg: "Not enough processes/resources to create a circular wait deadlock." });
            }
            
        } else if (mode === 'prevention') {
            // Prevention Mode: Linear allocation without circular wait.
            // Shows processes acquiring and then releasing sequentially
            for (let i = 0; i < pCount; i++) {
                const p = `P${i}`;
                const r = `R${i % rCount}`;
                steps.push({ type: 'request', from: p, to: r, msg: `${p} requests ${r}` });
                steps.push({ type: 'allocate', from: r, to: p, msg: `${r} allocated to ${p}` });
                steps.push({ type: 'release', from: p, to: r, msg: `${p} released ${r} (Finished)` });
            }
            steps.push({ type: 'success', msg: "All processes completed successfully. Deadlock prevented." });
            
        } else if (mode === 'mutex') {
            const r = `R0`;
            steps.push({ type: 'request', from: 'P0', to: r, msg: `P0 requests ${r}` });
            steps.push({ type: 'allocate', from: r, to: 'P0', msg: `${r} allocated to P0` });
            
            for (let i = 1; i < pCount; i++) {
                steps.push({ type: 'request', from: `P${i}`, to: r, msg: `P${i} requests ${r}` });
            }
            
            if (pCount > 1) {
                steps.push({ type: 'demo-mutex', msg: `Mutual Exclusion demonstrated: ${r} is exclusively held by P0. Other processes must wait.`, deadlock: false });
            } else {
                steps.push({ type: 'demo-mutex', msg: `Mutual Exclusion demonstrated: ${r} is exclusively held by P0.`, deadlock: false });
            }
            
        } else if (mode === 'holdwait') {
            const minCount = Math.min(pCount, rCount);
            
            for (let i = 0; i < minCount; i++) {
                steps.push({ type: 'request', from: `P${i}`, to: `R${i}`, msg: `P${i} requests R${i}` });
                steps.push({ type: 'allocate', from: `R${i}`, to: `P${i}`, msg: `R${i} allocated to P${i}` });
            }
            
            for (let i = 0; i < minCount - 1; i++) {
                steps.push({ type: 'request', from: `P${i}`, to: `R${i+1}`, msg: `P${i} requests R${i+1} (held by P${i+1})` });
            }
            
            for (let i = minCount; i < pCount; i++) {
                steps.push({ type: 'request', from: `P${i}`, to: `R0`, msg: `P${i} requests R0 (held by P0)` });
            }
            
            if (pCount === 1 && rCount > 1) {
                steps.push({ type: 'request', from: 'P0', to: 'R1', msg: `P0 requests R1` });
            }
            
            steps.push({ type: 'demo-holdwait', msg: `Hold and Wait demonstrated: Processes are holding resources while waiting for additional resources.`, deadlock: false });
            
        } else if (mode === 'nopreempt') {
            for (let i = 0; i < rCount; i++) {
                steps.push({ type: 'request', from: 'P0', to: `R${i}`, msg: `P0 requests R${i}` });
                steps.push({ type: 'allocate', from: `R${i}`, to: 'P0', msg: `R${i} allocated to P0` });
            }
            
            for (let i = 1; i < pCount; i++) {
                const targetR = `R${(i - 1) % rCount}`;
                steps.push({ type: 'request', from: `P${i}`, to: targetR, msg: `P${i} requests ${targetR}` });
            }
            
            if (pCount > 1) {
                steps.push({ type: 'demo-nopreempt', msg: `No Preemption demonstrated: OS cannot forcibly take resources from P0 to give to others.`, deadlock: false });
            } else {
                 steps.push({ type: 'demo-nopreempt', msg: `No Preemption demonstrated: Resources must be released voluntarily by P0.`, deadlock: false });
            }
            
        } else if (mode === 'circular') {
            const minCount = Math.min(pCount, rCount);
            if (minCount > 1) {
                for (let i = 0; i < minCount; i++) {
                    const p = `P${i}`;
                    const r = `R${i}`;
                    steps.push({ type: 'request', from: p, to: r, msg: `${p} requests ${r}` });
                    steps.push({ type: 'allocate', from: r, to: p, msg: `${r} allocated to ${p}` });
                }
                for (let i = 0; i < minCount; i++) {
                    const p = `P${i}`;
                    const rNext = `R${(i + 1) % minCount}`;
                    steps.push({ type: 'request', from: p, to: rNext, msg: `${p} requests ${rNext}` });
                }
                
                for (let i = minCount; i < pCount; i++) {
                    steps.push({ type: 'request', from: `P${i}`, to: `R0`, msg: `P${i} requests R0` });
                }
                
                steps.push({ type: 'demo-circular', msg: `Circular Wait demonstrated: Closed chain of processes waiting for each other.`, deadlock: true });
            } else {
                steps.push({ type: 'log', msg: "Need at least 2 processes and 2 resources to demonstrate Circular Wait." });
            }
        }
    }

    function setFinalStatus(isDeadlock) {
        const statusBox = document.querySelector('.status-box');
        if (isDeadlock) {
            statusBox.innerHTML = `<strong>Status:</strong> <span style="color:#ff0044;">DEADLOCK OCCURRED!</span><br>Time: ${simTime}`;
            statusBox.style.backgroundColor = '#ffe5ea';
            statusBox.style.border = '1px solid #ff0044';
        } else {
            statusBox.innerHTML = `<strong>Status:</strong> <span style="color:#4fc07b;">NO DEADLOCK</span><br>Time: ${simTime}`;
            statusBox.style.backgroundColor = '#e8faee';
            statusBox.style.border = '1px solid #4fc07b';
        }
    }
    
    function resetFinalStatus() {
        const statusBox = document.querySelector('.status-box');
        statusBox.innerHTML = `Running Time: <span id="sim-time-status">0</span>`;
        statusBox.style.backgroundColor = '#f0f4ff';
        statusBox.style.border = 'none';
    }

    // --- Initialization ---
    function initGraph() {
        // Clear DOM
        graphContainer.querySelectorAll('.node').forEach(n => n.remove());
        svgContainer.querySelectorAll('path').forEach(p => p.remove());
        edges = [];
        
        generateNodes();
        generateSimulationSteps();
        
        // Render Nodes
        Object.values(nodes).forEach(node => {
            const el = document.createElement('div');
            el.className = `node ${node.type}`;
            el.id = node.id;
            el.innerText = node.label;
            el.style.left = `${node.x}%`;
            el.style.top = `${node.y}%`;
            graphContainer.appendChild(el);
        });

        // Reset Log and State
        eventLog.innerHTML = `<li>Simulation ready. Click 'Start Simulation' to begin.</li>`;
        currentStep = 0;
        simTime = 0;
        updateTimeDisplay();
        resetFinalStatus();
        
        // Reset checkboxes
        condMutex.checked = false;
        condHoldWait.checked = false;
        condNoPreempt.checked = false;
        condCircular.checked = false;
        
        stopSimulation();
        btnStart.disabled = false;
    }

    // --- Graph Drawing ---
    function updateEdges() {
        svgContainer.querySelectorAll('path.edge-path').forEach(p => p.remove());
        
        // Remove viewBox because we draw using exact pixel coordinates
        svgContainer.removeAttribute('viewBox');
        svgContainer.removeAttribute('preserveAspectRatio');
        
        const containerRect = graphContainer.getBoundingClientRect();

        edges.forEach(edge => {
            const n1 = document.getElementById(edge.from);
            const n2 = document.getElementById(edge.to);
            
            if (!n1 || !n2) return;

            const rect1 = n1.getBoundingClientRect();
            const rect2 = n2.getBoundingClientRect();

            // Calculate pixel centers relative to the SVG container
            const x1 = rect1.left + rect1.width / 2 - containerRect.left;
            const y1 = rect1.top + rect1.height / 2 - containerRect.top;
            const x2 = rect2.left + rect2.width / 2 - containerRect.left;
            const y2 = rect2.top + rect2.height / 2 - containerRect.top;

            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', `M ${x1} ${y1} L ${x2} ${y2}`);
            
            path.classList.add('edge-path');
            path.classList.add(edge.type);
            
            svgContainer.appendChild(path);
        });
    }

    function addLog(msg, isDanger = false, isSuccess = false) {
        const li = document.createElement('li');
        li.innerText = msg;
        if (isDanger) li.style.color = '#ff0044';
        if (isSuccess) li.style.color = '#4fc07b';
        
        eventLog.appendChild(li);
        eventLog.parentElement.scrollTop = eventLog.parentElement.scrollHeight;
    }

    function updateTimeDisplay() {
        simTimeHeader.innerText = simTime;
        simTimeStatus.innerText = simTime;
    }

    // --- Simulation Logic ---
    function nextStep() {
        simTime += 15;
        updateTimeDisplay();
        
        if (currentStep >= steps.length) {
            stopSimulation();
            btnStart.disabled = true;
            return;
        }
        
        const step = steps[currentStep];
        
        if (step.type === 'log') {
            addLog(step.msg);
        } else if (step.type === 'request') {
            edges.push({ id: `${step.from}-${step.to}`, from: step.from, to: step.to, type: 'request' });
            addLog(step.msg);
        } else if (step.type === 'allocate') {
            edges = edges.filter(e => !(e.from === step.to && e.to === step.from)); // remove P->R
            edges.push({ id: `${step.from}-${step.to}`, from: step.from, to: step.to, type: 'allocation' }); // add R->P
            
            const pNode = document.getElementById(step.to); // 'to' is process for allocation
            if (pNode) pNode.classList.add('held');
            addLog(step.msg);
            
            const currentModeRadios = document.querySelectorAll('input[name="mode"]');
            const modeInput = Array.from(currentModeRadios).find(r => r.checked);
            const mode = modeInput ? modeInput.value : 'deadlock';
            
            if (mode === 'deadlock' || mode === 'prevention') {
                condMutex.checked = true;
                condNoPreempt.checked = true;
            }
        } else if (step.type === 'release') {
            edges = edges.filter(e => !(e.from === step.to && e.to === step.from)); // remove R->P allocation
            
            const pNode = document.getElementById(step.from); // 'from' is process for release
            if (pNode) {
                pNode.classList.remove('held');
                pNode.classList.add('completed');
                setTimeout(() => pNode.classList.remove('completed'), 1000);
            }
            addLog(step.msg);
        } else if (step.type === 'deadlock') {
            edges.forEach(e => {
                if (e.type === 'request') e.type = 'deadlock-edge';
            });
            document.querySelectorAll('.node').forEach(n => n.classList.add('deadlocked'));
            addLog(step.msg, true);
            
            condHoldWait.checked = true;
            condCircular.checked = true;
            
            setFinalStatus(true);
            btnStart.disabled = true;
            stopSimulation();
        } else if (step.type.startsWith('demo-')) {
            if (step.type === 'demo-mutex') condMutex.checked = true;
            if (step.type === 'demo-holdwait') condHoldWait.checked = true;
            if (step.type === 'demo-nopreempt') condNoPreempt.checked = true;
            if (step.type === 'demo-circular') {
                condCircular.checked = true;
                edges.forEach(e => {
                    if (e.type === 'request') e.type = 'deadlock-edge';
                });
                document.querySelectorAll('.node').forEach(n => n.classList.add('deadlocked'));
            }
            
            addLog(step.msg, false, true);
            if (step.deadlock) {
                addLog('❌ RESULT: DEADLOCK OCCURRED!', true, false);
            } else {
                addLog('✅ RESULT: NO DEADLOCK. System can still proceed.', false, true);
            }
            setFinalStatus(step.deadlock);
            
            btnStart.disabled = true;
            stopSimulation();
        } else if (step.type === 'success') {
            addLog(step.msg, false, true);
            addLog('✅ RESULT: NO DEADLOCK.', false, true);
            setFinalStatus(false);
            btnStart.disabled = true;
            stopSimulation();
        }

        updateEdges();
        currentStep++;
    }

    function startSimulation() {
        if (isRunning) return;
        if (currentStep >= steps.length) return;
        
        isRunning = true;
        const speed = parseFloat(speedSlider.value);
        const intervalMs = 1000 / speed;
        
        simInterval = setInterval(nextStep, intervalMs);
        btnStart.style.opacity = '0.5';
        btnPause.style.opacity = '1';
    }

    function stopSimulation() {
        isRunning = false;
        clearInterval(simInterval);
        btnStart.style.opacity = '1';
        btnPause.style.opacity = '0.5';
    }

    // --- Event Listeners ---
    btnStart.addEventListener('click', startSimulation);
    btnPause.addEventListener('click', stopSimulation);
    btnReset.addEventListener('click', initGraph);
    
    numProcessesSelect.addEventListener('change', initGraph);
    numResourcesSelect.addEventListener('change', initGraph);
    
    function attachRadioListeners() {
        document.querySelectorAll('input[name="mode"]').forEach(r => {
            r.removeEventListener('change', initGraph);
            r.addEventListener('change', initGraph);
        });
    }

    btnAllCond.addEventListener('click', () => {
        if (btnAllCond.classList.contains('active')) return;
        btnAllCond.classList.add('active');
        btnIndiv.classList.remove('active');
        
        radioGroupContainer.innerHTML = `
            <label class="radio-label"><input type="radio" name="mode" value="deadlock" checked> Demonstrate Deadlock</label>
            <label class="radio-label"><input type="radio" name="mode" value="prevention"> Show Prevention</label>
        `;
        attachRadioListeners();
        initGraph();
    });

    btnIndiv.addEventListener('click', () => {
        if (btnIndiv.classList.contains('active')) return;
        btnIndiv.classList.add('active');
        btnAllCond.classList.remove('active');
        
        radioGroupContainer.innerHTML = `
            <label class="radio-label"><input type="radio" name="mode" value="mutex" checked> Mutual Exclusion</label>
            <label class="radio-label"><input type="radio" name="mode" value="holdwait"> Hold and Wait</label>
            <label class="radio-label"><input type="radio" name="mode" value="nopreempt"> No Preemption</label>
            <label class="radio-label"><input type="radio" name="mode" value="circular"> Circular Wait</label>
        `;
        attachRadioListeners();
        initGraph();
    });

    attachRadioListeners();
    window.addEventListener('resize', updateEdges);

    speedSlider.addEventListener('input', (e) => {
        speedLabel.innerText = `${e.target.value}x`;
        if (isRunning) {
            stopSimulation();
            startSimulation();
        }
    });

    // Initial setup
    initGraph();
    btnPause.style.opacity = '0.5'; // initially paused
});
