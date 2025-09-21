document.addEventListener('DOMContentLoaded', () => {
    const pageId = document.body.id;

    // --- HELPER FUNCTION to add messages to simulator screens ---
    const logToScreen = (screenElement, message) => {
        if (!screenElement) return;
        const p = document.createElement('p');
        p.textContent = `> ${message}`;
        screenElement.appendChild(p);
        screenElement.scrollTop = screenElement.scrollHeight; // Auto-scroll to bottom
    };

    // --- (Your existing simple simulator logic for FTIR, GC, etc. would be here) ---


    // --- QUIZ ZONE LOGIC ---
    if (pageId === 'quiz-page') {
        const questions = [
            // Original Questions
            { question: "In HPLC, what does the 'HP' stand for?", options: ["High Purity", "High Pressure", "High Performance", "Both High Pressure & High Performance"], correctAnswer: "Both High Pressure & High Performance" },
            { question: "What physical property does FTIR spectroscopy primarily measure?", options: ["Absorption of UV light", "Molecular mass", "Absorption of Infrared radiation by chemical bonds", "Nuclear spin"], correctAnswer: "Absorption of Infrared radiation by chemical bonds" },
            { question: "Gas Chromatography is most suitable for analyzing compounds that are:", options: ["Highly soluble in water", "Very large proteins", "Volatile or can be vaporized", "Inorganic salts"], correctAnswer: "Volatile or can be vaporized" },
            { question: "The component where separation occurs in HPLC and GC is called the:", options: ["Injector", "Pump", "Column", "Detector"], correctAnswer: "Column" },
            { question: "An FTIR spectrum is typically plotted as % Transmittance vs:", options: ["Time", "Wavenumber (cm⁻¹)", "Wavelength (nm)", "Magnetic Field Strength"], correctAnswer: "Wavenumber (cm⁻¹)" },
            { question: "Which part of a GC system is responsible for heating the column?", options: ["The detector", "The injector", "The oven", "The gas tank"], correctAnswer: "The oven" },
            
            // New Advanced Questions
            { question: "In Mass Spectrometry, what does 'm/z' on the x-axis represent?", options: ["Molecular Size", "Magnetic Zone", "Mass-to-charge ratio", "Molecule-to-z-axis ratio"], correctAnswer: "Mass-to-charge ratio" },
            { question: "In the HPLC simulator, increasing the Methanol % in the mobile phase will typically cause the retention time to:", options: ["Increase", "Decrease", "Stay the same", "Become unpredictable"], correctAnswer: "Decrease" },
            { question: "Why is a 'Background Scan' performed before a sample scan in FTIR?", options: ["To heat up the instrument", "To calibrate the laser frequency", "To measure and subtract the spectrum of air (CO₂ and H₂O)", "To clean the sample holder"], correctAnswer: "To measure and subtract the spectrum of air (CO₂ and H₂O)" },
            { question: "In a GC temperature program, what is the 'ramp rate'?", options: ["The speed of the carrier gas", "The rate at which the oven temperature increases", "The speed of the detector", "The rate of sample injection"], correctAnswer: "The rate at which the oven temperature increases" },
            { question: "In a mass spectrum, the peak with the highest m/z value often represents the:", options: ["Smallest fragment", "Solvent", "Base peak", "Molecular ion (the intact molecule)"], correctAnswer: "Molecular ion (the intact molecule)" },
            { question: "In the HPLC simulator, what happens to the peak size if you set the detector wavelength far from the compound's optimal wavelength?", options: ["The peak gets larger", "The peak gets smaller or disappears", "The retention time changes", "The peak splits in two"], correctAnswer: "The peak gets smaller or disappears" }
        ];
        
        const questionTextEl = document.getElementById('question-text');
        const optionsContainerEl = document.getElementById('options-container');
        const feedbackTextEl = document.getElementById('feedback-text');
        const progressBar = document.getElementById('quiz-progress-bar');
        
        let currentQuestionIndex = 0;
        let score = 0;

        function loadQuestion() {
            if (!questionTextEl) return; // Exit if not on quiz page
            
            progressBar.style.width = `${(currentQuestionIndex / questions.length) * 100}%`;

            if (currentQuestionIndex < questions.length) {
                const currentQuestion = questions[currentQuestionIndex];
                questionTextEl.textContent = `Q${currentQuestionIndex + 1}: ${currentQuestion.question}`;
                optionsContainerEl.innerHTML = '';
                feedbackTextEl.textContent = `Score: ${score} / ${questions.length}`;

                currentQuestion.options.forEach(option => {
                    const button = document.createElement('button');
                    button.textContent = option;
                    button.classList.add('option-btn');
                    button.addEventListener('click', () => selectAnswer(button, option, currentQuestion.correctAnswer));
                    optionsContainerEl.appendChild(button);
                });
            } else {
                questionTextEl.textContent = "Quiz Complete!";
                optionsContainerEl.innerHTML = `<h2 style="text-align: center;">Congratulations! Your final score is ${score} out of ${questions.length}.</h2>`;
                feedbackTextEl.textContent = '';
                progressBar.style.width = '100%';
            }
        }

        function selectAnswer(button, selectedOption, correctAnswer) {
            Array.from(optionsContainerEl.children).forEach(btn => btn.disabled = true);

            if (selectedOption === correctAnswer) {
                button.classList.add('correct');
                feedbackTextEl.textContent = "Correct!";
                score++;
            } else {
                button.classList.add('incorrect');
                feedbackTextEl.textContent = `Incorrect. The correct answer was: ${correctAnswer}`;
            }

            setTimeout(() => {
                currentQuestionIndex++;
                loadQuestion();
            }, 2000);
        }
        
        loadQuestion();
    }
});