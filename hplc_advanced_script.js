// --- HTML Connections ---
const canvas = document.getElementById('chromatogramCanvas');
const runButton = document.getElementById('runButton');
const saveButton = document.getElementById('saveButton');
const loadButton = document.getElementById('loadButton');
const reportContainer = document.getElementById('report-container');
const compoundSelect = document.getElementById('compoundSelect');
const injectionVolumeInput = document.getElementById('injectionVolume');
const wavelengthInput = document.getElementById('wavelength');
const flowRateInput = document.getElementById('flowRate');
const compositionInput = document.getElementById('composition');
const runTimeInput = document.getElementById('runTime');
const efficiencyInput = document.getElementById('efficiency');
const tailingFactorInput = document.getElementById('tailingFactor');
const efficiencyValueSpan = document.getElementById('efficiencyValue');
const tailingFactorValueSpan = document.getElementById('tailingFactorValue');
const liveTimeDisplay = document.getElementById('liveTime');
const liveSignalDisplay = document.getElementById('liveSignal');

// --- Library & Engine ---
const baselineParameters = { flowRate: 1.0, composition: 60 };
const compoundLibrary = {
    paracetamol: { name: "Paracetamol", baseRt: 3.8, optimalWavelength: 245 },
    aspirin: { name: "Aspirin", baseRt: 2.5, optimalWavelength: 230 },
    caffeine: { name: "Caffeine", baseRt: 2.9, optimalWavelength: 273 }
};

function runHPLCSimulation(compound, userParams) {
    let calculatedRt = compound.baseRt;
    const flowRateFactor = baselineParameters.flowRate / userParams.flowRate;
    calculatedRt *= flowRateFactor;
    const compositionFactor = baselineParameters.composition / userParams.composition;
    calculatedRt *= compositionFactor;
    return parseFloat(calculatedRt.toFixed(2));
}

// --- Chart.js Setup ---
let hplcChart = null;
let animationId = null;
let lastPeaks = [];
const animationDuration = 4000;

const glowPlugin = {
  id: 'glow',
  afterDatasetsDraw: (chart) => {
    const ctx = chart.ctx;
    ctx.save();
    ctx.shadowColor = '#00aeff';
    ctx.shadowBlur = 8;
    chart.data.datasets.forEach((dataset, i) => {
      if (chart.isDatasetVisible(i)) {
        const meta = chart.getDatasetMeta(i);
        ctx.strokeStyle = dataset.borderColor;
        meta.controller.draw();
      }
    });
    ctx.restore();
  }
};

function initializeChart() {
    const ctx = canvas.getContext('2d');
    hplcChart = new Chart(ctx, {
        type: 'line',
        data: { datasets: [{ data: [], borderColor: '#00aeff', backgroundColor: 'rgba(0, 174, 255, 0.1)', borderWidth: 1.5, fill: true, tension: 0.4, pointRadius: 0 }] },
        plugins: [glowPlugin],
        options: {
            maintainAspectRatio: false,
            animation: { duration: 0 },
            scales: {
                x: { type: 'linear', position: 'bottom', title: { display: true, text: 'Time (min)', color: '#a0aec0' }, ticks: { color: '#a0aec0' }, grid: { color: 'rgba(74, 85, 104, 0.4)' }},
                y: { title: { display: true, text: 'Signal (mAU)', color: '#a0aec0' }, ticks: { color: '#a0aec0' }, grid: { color: 'rgba(74, 85, 104, 0.4)' }, min: 0 }
            },
            plugins: { legend: { display: false }, tooltip: { enabled: false } }
        }
    });
}

function generateChromatogramData(peaks, maxTime, efficiency, tailingFactor) {
    const dataPoints = [];
    const resolution = 500;
    for (let i = 0; i <= resolution; i++) {
        const x = (i / resolution) * maxTime;
        let y = 0;
        peaks.forEach(peak => {
            if (peak.height > 1) {
                const mean = peak.rt;
                const height = peak.height;
                const stdDev_base = (4 * mean) / Math.sqrt(efficiency);
                const stdDev = (x < mean) ? stdDev_base : stdDev_base * tailingFactor;
                y += height * Math.exp(-Math.pow(x - mean, 2) / (2 * Math.pow(stdDev, 2)));
            }
        });
        dataPoints.push({ x: x, y: y });
    }
    return dataPoints;
}

function startLiveAnimation(fullData, maxTime, yMax) {
    let startTime = null;
    hplcChart.options.scales.y.max = yMax;
    function animationLoop(timestamp) {
        if (!startTime) startTime = timestamp;
        const elapsedTime = timestamp - startTime;
        const progress = Math.min(elapsedTime / animationDuration, 1);
        const pointsToShow = Math.floor(progress * fullData.length);
        const currentData = fullData.slice(0, pointsToShow);
        const lastPoint = currentData[currentData.length - 1] || { x: 0, y: 0 };
        liveTimeDisplay.textContent = lastPoint.x.toFixed(2);
        liveSignalDisplay.textContent = lastPoint.y.toFixed(0);
        hplcChart.data.datasets[0].data = currentData;
        hplcChart.options.scales.x.max = maxTime;
        hplcChart.update('none');
        if (progress < 1) {
            animationId = requestAnimationFrame(animationLoop);
        } else {
            runButton.disabled = false;
        }
    }
    animationId = requestAnimationFrame(animationLoop);
}

function executeSimulation() {
    if (animationId) cancelAnimationFrame(animationId);
    runButton.disabled = true;
    reportContainer.innerHTML = "";
    const currentUserParams = { flowRate: parseFloat(flowRateInput.value), composition: parseFloat(compositionInput.value) };
    const injectionVolume = parseFloat(injectionVolumeInput.value);
    const wavelength = parseFloat(wavelengthInput.value);
    const runTime = parseFloat(runTimeInput.value);
    const efficiency = parseFloat(efficiencyInput.value);
    const tailingFactor = parseFloat(tailingFactorInput.value);
    let compoundsToSimulate = [];
    if (compoundSelect.value === "mixture") {
        compoundsToSimulate.push(compoundLibrary.aspirin, compoundLibrary.caffeine);
    } else {
        compoundsToSimulate.push(compoundLibrary[compoundSelect.value]);
    }
    const peaks = compoundsToSimulate.map(compound => {
        const wavelengthDiff = Math.abs(wavelength - compound.optimalWavelength);
        const efficiencyFactor = Math.max(0, 1 - (wavelengthDiff / 50));
        return { name: compound.name, rt: runHPLCSimulation(compound, currentUserParams), injectionVolume: injectionVolume, height: (injectionVolume / 100) * 300 * efficiencyFactor };
    });
    const maxPeakHeight = Math.max(...peaks.map(p => p.height), 100);
    const yAxisMax = maxPeakHeight * 1.2;
    lastPeaks = peaks.filter(p => p.height > 1);
    const allDataPoints = generateChromatogramData(peaks, runTime, efficiency, tailingFactor);
    startLiveAnimation(allDataPoints, runTime, yAxisMax);
    calculateAndDisplayReport(lastPeaks);
}

function calculateAndDisplayReport(peaks) {
    if (peaks.length === 0) { reportContainer.innerHTML = ""; return; }
    let tableHTML = `<table class="report-table"><tr><th>Peak #</th><th>Name</th><th>Ret. Time (min)</th><th>Height (mAU)</th></tr>`;
    peaks.forEach((peak, index) => {
        tableHTML += `<tr><td>${index + 1}</td><td>${peak.name}</td><td>${peak.rt}</td><td>${peak.height.toFixed(0)}</td></tr>`;
    });
    tableHTML += `</table><button id="exportButton" class="sim-button">Export to CSV 📄</button>`;
    reportContainer.innerHTML = tableHTML;
    document.getElementById('exportButton').addEventListener('click', exportToCSV);
}

function exportToCSV() {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Peak #,Name,Retention Time (min),Height (mAU)\r\n";
    lastPeaks.forEach((peak, index) => {
        csvContent += `${index + 1},${peak.name},${peak.rt},${peak.height.toFixed(0)}\r\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "hplc_report.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function saveMethod() {
    const methodSettings = {
        sample: compoundSelect.value, injectionVolume: injectionVolumeInput.value, wavelength: wavelengthInput.value,
        flowRate: flowRateInput.value, composition: compositionInput.value, runTime: runTimeInput.value,
        efficiency: efficiencyInput.value, tailingFactor: tailingFactorInput.value
    };
    localStorage.setItem('hplcMethod', JSON.stringify(methodSettings));
    alert('Method saved successfully!');
}

function loadMethod() {
    const savedMethod = localStorage.getItem('hplcMethod');
    if (savedMethod) {
        const s = JSON.parse(savedMethod);
        compoundSelect.value = s.sample;
        injectionVolumeInput.value = s.injectionVolume;
        wavelengthInput.value = s.wavelength;
        flowRateInput.value = s.flowRate;
        compositionInput.value = s.composition;
        runTimeInput.value = s.runTime;
        efficiencyInput.value = s.efficiency;
        tailingFactorInput.value = s.tailingFactor;
        updateSliderLabels();
    }
}

function updateSliderLabels() {
    efficiencyValueSpan.textContent = efficiencyInput.value;
    tailingFactorValueSpan.textContent = tailingFactorInput.value;
}

runButton.addEventListener('click', executeSimulation);
saveButton.addEventListener('click', saveMethod);
loadButton.addEventListener('click', loadMethod);
efficiencyInput.addEventListener('input', updateSliderLabels);
tailingFactorInput.addEventListener('input', updateSliderLabels);

window.addEventListener('load', () => {
    initializeChart();
    loadMethod();
});