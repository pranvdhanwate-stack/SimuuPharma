document.addEventListener('DOMContentLoaded', () => {
    // --- Element Connections ---
    const canvas = document.getElementById('ftirChart');
    const statusText = document.getElementById('statusText');
    const backgroundScanBtn = document.getElementById('backgroundScanBtn');
    const sampleScanBtn = document.getElementById('sampleScanBtn');
    const sampleSelect = document.getElementById('sampleSelect');
    const scanCountSelect = document.getElementById('scanCount');
    const resolutionSelect = document.getElementById('resolution');
    const analysisSection = document.getElementById('analysis-section');
    const standardSelect = document.getElementById('standardSelect');
    const overlayBtn = document.getElementById('overlayBtn');

    let ftirChart = null;

    // --- Scientific Data Library for Spectra ---
    // Positions of major peaks [wavenumber, intensity, width]
    const spectralData = {
        paracetamol: [
            [3320, 50, 80], [3160, 40, 50], [1650, 10, 8], [1560, 20, 15], 
            [1505, 25, 10], [1260, 35, 20], [837, 45, 10]
        ],
        ipa: [ // Isopropyl Alcohol
            [3350, 15, 150], [2970, 10, 20], [1380, 50, 10], [1130, 40, 30], [950, 60, 15]
        ]
    };

    // --- Chart.js Setup ---
    function initializeChart() {
        if (ftirChart) { ftirChart.destroy(); }
        const ctx = canvas.getContext('2d');
        ftirChart = new Chart(ctx, {
            type: 'line',
            data: { datasets: [] }, // Start with no datasets
            options: {
                maintainAspectRatio: false,
                animation: { duration: 0 },
                scales: {
                    x: { 
                        type: 'linear', 
                        reverse: true, 
                        min: 400, max: 4000,
                        title: { display: true, text: 'Wavenumber (cm⁻¹)', color: '#a0aec0' },
                        ticks: { color: '#a0aec0' },
                        grid: { color: 'rgba(74, 85, 104, 0.4)' }
                    },
                    y: { 
                        min: 0, max: 110,
                        title: { display: true, text: '% Transmittance', color: '#a0aec0' },
                        ticks: { color: '#a0aec0' },
                        grid: { color: 'rgba(74, 85, 104, 0.4)' }
                    }
                },
                plugins: { legend: { labels: { color: '#e2e8f0' } } }
            }
        });
    }

    // --- Data Generation Engine ---
    function generateSpectrumData(peaks, resolution, noiseLevel) {
        const dataPoints = [];
        for (let wn = 4000; wn >= 400; wn -= resolution) {
            let transmittance = 100 - (Math.random() * noiseLevel); // Start with baseline + noise
            peaks.forEach(peak => {
                const [mean, intensity, width] = peak;
                const stdDev = width / resolution;
                transmittance -= intensity * Math.exp(-Math.pow(wn - mean, 2) / (2 * Math.pow(stdDev, 2)));
            });
            dataPoints.push({ x: wn, y: Math.max(0, transmittance) });
        }
        return dataPoints;
    }

    // --- Workflow Logic ---
    backgroundScanBtn.addEventListener('click', () => {
        statusText.textContent = "Scanning Background...";
        backgroundScanBtn.disabled = true;
        setTimeout(() => {
            statusText.textContent = "Ready for Sample";
            sampleScanBtn.disabled = false;
        }, 2000);
    });

    sampleScanBtn.addEventListener('click', () => {
        statusText.textContent = `Analyzing Sample...`;
        sampleScanBtn.disabled = true;

        const sampleId = sampleSelect.value;
        const resolution = parseInt(resolutionSelect.value);
        const noise = 100 / (parseInt(scanCountSelect.value) * 10); // More scans = less noise
        
        const peakData = spectralData[sampleId];
        const fullData = generateSpectrumData(peakData, resolution, noise);
        
        // Add the new data as the primary dataset
        ftirChart.data.datasets = [{
            label: `Sample: ${sampleSelect.options[sampleSelect.selectedIndex].text}`,
            data: [],
            borderColor: '#00aeff',
            borderWidth: 1.5,
            tension: 0.4,
            pointRadius: 0
        }];
        ftirChart.update();
        
        animateScan(fullData, 'Sample Scan Complete');
    });
    
    overlayBtn.addEventListener('click', () => {
        const standardId = standardSelect.value;
        if (standardId === 'none' || ftirChart.data.datasets.length > 1) return;

        statusText.textContent = `Overlaying Standard...`;
        const resolution = parseInt(resolutionSelect.value);
        const peakData = spectralData[standardId];
        const fullData = generateSpectrumData(peakData, resolution, 0.1); // Low noise for standard

        // Add the standard as a second dataset
        ftirChart.data.datasets.push({
            label: `Standard: ${standardSelect.options[standardSelect.selectedIndex].text}`,
            data: fullData,
            borderColor: '#e74c3c', // Red color for standard
            borderWidth: 1.5,
            borderDash: [5, 5], // Make it a dashed line
            tension: 0.4,
            pointRadius: 0
        });
        ftirChart.update();
        statusText.textContent = `Overlay Complete`;
    });

    function animateScan(fullData, completeMessage) {
        let startTime = null;
        const animationDuration = 2500;
        
        function animationLoop(timestamp) {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / animationDuration, 1);
            const pointsToShow = Math.floor(progress * fullData.length);
            ftirChart.data.datasets[0].data = fullData.slice(0, pointsToShow);
            ftirChart.update('none');

            if (progress < 1) {
                requestAnimationFrame(animationLoop);
            } else {
                statusText.textContent = completeMessage;
                analysisSection.style.display = 'block'; // Show the analysis section
            }
        }
        requestAnimationFrame(animationLoop);
    }

    initializeChart();
});