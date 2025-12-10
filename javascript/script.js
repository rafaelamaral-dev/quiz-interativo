// --- VARIÁVEIS DO DOM ---
const quizContent = document.getElementById('quiz-content');
const loadingMessage = document.getElementById('loading-message');

// --- CONSTANTES ---
// URL da API OpenTDB para 10 perguntas de múltipla escolha (categoria e dificuldade abertas)
const API_URL = 'https://opentdb.com/api.php?amount=10&type=multiple';

let currentQuestionIndex = 0;
let score = 0;
let questions = []; // Array que armazenará as perguntas da API

// Função principal para buscar as perguntas da API
async function fetchQuestions() {
    // 1. Mostra a mensagem de carregamento
    loadingMessage.textContent = 'Aguarde, buscando dados da API...';
    
    try {
        // 2. FETCH: Faz a requisição à API (retorna uma Promise de Resposta)
        // O 'await' pausa a execução da função ATÉ que a resposta da rede chegue.
        const response = await fetch(API_URL);

        // 3. Verifica se a resposta foi bem-sucedida (status 200)
        if (!response.ok) {
            // Se o status HTTP não for OK, lança um erro para ser pego pelo 'catch'
            throw new Error(`Erro HTTP! Status: ${response.status}`);
        }

        // 4. JSON: Converte a resposta para JSON (retorna uma Promise de Dados)
        // O 'await' pausa a execução ATÉ que a conversão dos dados seja concluída.
        const data = await response.json();

        // 5. Verifica o código de resposta específico da API (0 = sucesso)
        if (data.response_code !== 0) {
            throw new Error(`Erro da API: Código ${data.response_code}. Tente novamente.`);
        }
        
        // 6. Armazena as perguntas
        questions = data.results; 

        // 7. Remove a mensagem de carregamento e inicia o quiz
        loadingMessage.remove(); 
        document.querySelector('.quiz-container header p').textContent = '';
        displayQuestion();

    } catch (error) {
        // 8. Tratamento de Erro: Se qualquer 'await' ou 'throw' falhar, o código vem para cá.
        console.error('Falha ao carregar as perguntas:', error);
        document.querySelector('.quiz-container header p').textContent = '';
        loadingMessage.textContent = `Erro ao carregar perguntas: ${error.message}. Verifique a sua conexão.`;
    }
}

// Função para exibir a pergunta atual
function displayQuestion() {
    // Verifica se ainda há perguntas
    if (currentQuestionIndex >= questions.length) {
        // Se acabaram, mostra a tela de resultados
        showResults();
        return;
    }
    
    // Pega a pergunta atual
    const currentQuestion = questions[currentQuestionIndex];
    
    // Combina as respostas incorretas e a correta
    const answers = [
        ...currentQuestion.incorrect_answers,
        currentQuestion.correct_answer
    ];
    
    // O array 'answers' precisa ser embaralhado para que a resposta correta não seja sempre a última.
    // Usaremos uma função simples de embaralhamento (shuffle) a seguir.
    shuffleArray(answers);
    
    // --- 1. Monta o HTML da pergunta ---
    const questionHTML = `
        <div class="question-box">
            <p class="question-text">${currentQuestionIndex + 1} de ${questions.length}: ${currentQuestion.question}</p>
            <div class="answers-container">
                ${answers.map(answer => `
                    <button class="answer-button" data-answer="${answer}">
                        ${answer}
                    </button>
                `).join('')}
            </div>
            <div id="feedback-message" class="hidden"></div>
        </div>
    `;

    // 2. Insere o HTML no contêiner
    quizContent.innerHTML = questionHTML;
    
    // 3. Adiciona os event listeners aos novos botões
    const answerButtons = document.querySelectorAll('.answer-button');
    answerButtons.forEach(button => {
        button.addEventListener('click', handleAnswerClick);
    });
}

// Função utilitária para embaralhar um array (Fisher-Yates)
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// Função de placeholder para tratar o clique
// VARIÁVEL DE CONTROLE: Impede cliques múltiplos enquanto a resposta é processada
let canClick = true; 

// Função que lida com o clique na resposta
function handleAnswerClick(event) {
    if (!canClick) return; // Ignora o clique se canClick for falso

    canClick = false; // Desativa cliques para processamento

    const selectedButton = event.target;
    const selectedAnswer = selectedButton.dataset.answer;
    const currentQuestion = questions[currentQuestionIndex];
    const correctAnswer = currentQuestion.correct_answer;

    // 1. CHECAGEM: Verifica se a resposta selecionada está correta
    if (selectedAnswer === correctAnswer) {
        score++;
        selectedButton.classList.add('correct'); // Aplica estilo verde
        // Opcional: Mostra feedback na área de mensagem
        // document.getElementById('feedback-message').textContent = 'Correto!';
    } else {
        selectedButton.classList.add('incorrect'); // Aplica estilo vermelho
        // Opcional: Mostra feedback e realça a correta
        // document.getElementById('feedback-message').textContent = `Errado! A resposta era: ${correctAnswer}`;

        // Realça a resposta correta em verde
        document.querySelectorAll('.answer-button').forEach(button => {
            if (button.dataset.answer === correctAnswer) {
                button.classList.add('correct');
            }
        });
    }

    // 2. DESABILITA OS BOTÕES restantes (impede que o usuário mude de ideia)
    document.querySelectorAll('.answer-button').forEach(button => {
        button.disabled = true;
    });

    // 3. NAVEGAÇÃO: Espera um pouco antes de ir para a próxima pergunta
    setTimeout(() => {
        currentQuestionIndex++;
        canClick = true; // Reativa o clique para a próxima pergunta
        displayQuestion(); // Chama a próxima pergunta (ou showResults)
    }, 1500); // Espera 1.5 segundo para o usuário ver o feedback
}

// Função para exibir a tela de resultados
function showResults() {
    // 1. Esconde a área do quiz e mostra a área de resultados
    quizContent.innerHTML = '';
    document.querySelector('.quiz-container header p').textContent = 'Quiz Finalizado!';

    const resultsArea = document.getElementById('results-area');
    const scoreElement = document.getElementById('score');
    const restartButton = document.getElementById('restart-button');

    // 2. Atualiza a pontuação
    scoreElement.textContent = `${score} / ${questions.length}`;

    // 3. Exibe a área de resultados
    resultsArea.classList.remove('hidden');

    // 4. Adiciona o listener para o botão de reiniciar
    restartButton.addEventListener('click', restartQuiz);
}

// Função para reiniciar o quiz
function restartQuiz() {
    // 1. Reseta as variáveis de estado
    currentQuestionIndex = 0;
    score = 0;
    
    // 2. Esconde a área de resultados
    document.getElementById('results-area').classList.add('hidden');
    
    // 3. Limpa a mensagem do header e re-inicia o processo de fetch
    document.querySelector('.quiz-container header p').textContent = 'Carregando perguntas...';
    
    // NOTA: É uma boa prática buscar novas perguntas, caso o usuário queira um quiz diferente
    fetchQuestions();
}

// Mantenha esta linha no final do arquivo:
fetchQuestions();