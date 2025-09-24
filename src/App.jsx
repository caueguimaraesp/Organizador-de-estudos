import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Progress } from '@/components/ui/progress.jsx'
import { Separator } from '@/components/ui/separator.jsx'
import { BookOpen, Clock, Target, TrendingUp, Plus, Trash2, Calendar, BarChart3, RotateCcw, Edit } from 'lucide-react'
import './App.css'

function App() {
  const daysOfWeek = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']

  const [studyData, setStudyData] = useState(() => {
    const savedData = localStorage.getItem('studyPlannerData')
    const initialData = savedData ? JSON.parse(savedData) : {
      dailyHours: { 'Segunda': 0, 'Terça': 0, 'Quarta': 0, 'Quinta': 0, 'Sexta': 0, 'Sábado': 0, 'Domingo': 0 },
      weeklyHours: 0,
      subjects: [],
      customSchedule: {}
    }

    // Initialize customSchedule if it's not present or empty
    if (!initialData.customSchedule || Object.keys(initialData.customSchedule).length === 0) {
      daysOfWeek.forEach(day => {
        initialData.customSchedule[day] = [];
      });
    }

    return initialData;
  })

  const [newSubject, setNewSubject] = useState({
    name: '',
    difficultyWeight: 5, // Renamed from 'weight' to avoid confusion with calculated weight
    minHoursPerWeek: 0,
    maxHoursPerWeek: 0,
    questionsPerWeek: 0,
    knowledgeLevel: 5,
    difficulty: 5,
    priority: 5,
    examDate: '',
    startDate: '',
    endDate: ''
  })

  const [weeklyProgress, setWeeklyProgress] = useState({})
  const [currentWeekNumber, setCurrentWeekNumber] = useState(() => {
    const savedWeek = localStorage.getItem('currentWeekNumber')
    return savedWeek ? parseInt(savedWeek) : 1
  })

  // Salvar dados no localStorage
  useEffect(() => {
    localStorage.setItem('studyPlannerData', JSON.stringify(studyData))
  }, [studyData])

  useEffect(() => {
    localStorage.setItem('currentWeekNumber', currentWeekNumber.toString())
  }, [currentWeekNumber])

  // Calcular weeklyHours com base nas dailyHours
  useEffect(() => {
    const totalWeeklyHours = Object.values(studyData.dailyHours).reduce((sum, hours) => sum + hours, 0);
    setStudyData(prev => ({ ...prev, weeklyHours: totalWeeklyHours }));
  }, [studyData.dailyHours]);

  // Função para adicionar nova matéria
  const addSubject = () => {
    if (newSubject.name.trim() === '') {
      alert('Por favor, insira o nome da matéria!')
      return
    }

    // Validar se já existe uma matéria com o mesmo nome
    if (studyData.subjects.some(subject => subject.name.toLowerCase() === newSubject.name.trim().toLowerCase())) {
      alert('Já existe uma matéria com este nome!')
      return
    }

    // Validar horas mínimas e máximas
    if (newSubject.minHoursPerWeek > newSubject.maxHoursPerWeek && newSubject.maxHoursPerWeek > 0) {
      alert('As horas mínimas não podem ser maiores que as horas máximas!')
      return
    }

    // O peso inicial é uma média ponderada dos inputs do usuário
    const initialWeight = Math.round(
      (newSubject.difficultyWeight + newSubject.difficulty + (11 - newSubject.knowledgeLevel) + newSubject.priority) / 4
    )

    const subject = {
      id: Date.now(),
      name: newSubject.name.trim(),
      initialWeight: initialWeight, // Peso original do usuário
      currentWeight: initialWeight, // Peso que será ajustado
      minHoursPerWeek: newSubject.minHoursPerWeek,
      maxHoursPerWeek: newSubject.maxHoursPerWeek,
      questionsPerWeek: newSubject.questionsPerWeek,
      knowledgeLevel: newSubject.knowledgeLevel,
      difficulty: newSubject.difficulty,
      priority: newSubject.priority,
      examDate: newSubject.examDate,
      startDate: newSubject.startDate,
      endDate: newSubject.endDate,
      hoursStudied: 0,
      questionsDone: 0,
      questionsCorrect: 0,
      lastWeekHoursStudied: 0,
      lastWeekQuestionsDone: 0,
      lastWeekQuestionsCorrect: 0,
      revisions: [] // Para revisões espaçadas
    }

    setStudyData(prev => ({
      ...prev,
      subjects: [...prev.subjects, subject]
    }))

    setNewSubject({
      name: '',
      difficultyWeight: 5,
      minHoursPerWeek: 0,
      maxHoursPerWeek: 0,
      questionsPerWeek: 0,
      knowledgeLevel: 5,
      difficulty: 5,
      priority: 5,
      examDate: '',
      startDate: '',
      endDate: ''
    })

    console.log(`✅ Matéria "${subject.name}" adicionada com sucesso!`)
  }

  // Função para remover matéria
  const removeSubject = (id) => {
    const subject = studyData.subjects.find(s => s.id === id)
    if (subject && confirm(`Tem certeza que deseja remover a matéria "${subject.name}"? Esta ação não pode ser desfeita.`)) {
      setStudyData(prev => ({
        ...prev,
        subjects: prev.subjects.filter(subject => subject.id !== id)
      }))
      console.log(`🗑️ Matéria "${subject.name}" removida`)
    }
  }

  // Função para registrar horas estudadas e questões feitas
  const logStudyProgress = (subjectId, hours, questions, correct) => {
    // Validação de entrada
    if (hours < 0 || questions < 0 || correct < 0) {
      alert('Os valores não podem ser negativos!')
      return
    }
    
    if (correct > questions) {
      alert('O número de questões corretas não pode ser maior que o total de questões!')
      return
    }

    setStudyData(prev => ({
      ...prev,
      subjects: prev.subjects.map(subject =>
        subject.id === subjectId
          ? {
              ...subject,
              hoursStudied: (subject.hoursStudied || 0) + hours,
              questionsDone: (subject.questionsDone || 0) + questions,
              questionsCorrect: (subject.questionsCorrect || 0) + correct
            }
          : subject
      )
    }))

    // Feedback visual de sucesso
    if (hours > 0 || questions > 0) {
      const subjectName = studyData.subjects.find(s => s.id === subjectId)?.name || 'Matéria'
      console.log(`✅ Progresso registrado para ${subjectName}: ${hours}h, ${questions} questões, ${correct} corretas`)
    }
  }

  // Função para calcular progresso semanal
  const calculateWeeklyProgress = () => {
    const progress = {}
    let totalAchievedHours = 0
    let totalTargetHours = Object.values(studyData.customSchedule).reduce((sum, daySchedule) => {
      return sum + daySchedule.reduce((subSum, block) => subSum + (block.hours || 0), 0);
    }, 0);
    let totalAchievedQuestions = 0
    let totalTargetQuestions = studyData.subjects.reduce((sum, subject) => sum + (subject.questionsPerWeek || 0), 0);
    let totalAchievedCorrectQuestions = 0;

    studyData.subjects.forEach(subject => {
      // Target hours for a subject are now based on the custom schedule
      const targetHours = Object.values(studyData.customSchedule).reduce((sum, daySchedule) => {
        return sum + daySchedule.filter(block => block.subjectId === subject.id).reduce((subSum, block) => subSum + (block.hours || 0), 0);
      }, 0);

      const studiedHours = subject.hoursStudied || 0
      const targetQuestions = subject.questionsPerWeek || 0
      const doneQuestions = subject.questionsDone || 0
      const correctQuestions = subject.questionsCorrect || 0;

      totalAchievedHours += studiedHours
      totalAchievedQuestions += doneQuestions
      totalAchievedCorrectQuestions += correctQuestions;

      progress[subject.id] = {
        hoursProgress: targetHours > 0 ? Math.round((studiedHours / targetHours) * 100) : 0,
        questionsProgress: targetQuestions > 0 ? Math.round((doneQuestions / targetQuestions) * 100) : 0,
        correctQuestionsRate: doneQuestions > 0 ? Math.round((correctQuestions / doneQuestions) * 100) : 0,
        targetHours,
        studiedHours,
        targetQuestions,
        doneQuestions,
        correctQuestions
      }
    })

    progress.overall = {
      hoursProgress: totalTargetHours > 0 ? Math.round((totalAchievedHours / totalTargetHours) * 100) : 0,
      questionsProgress: totalTargetQuestions > 0 ? Math.round((totalAchievedQuestions / totalTargetQuestions) * 100) : 0,
      correctQuestionsRate: totalAchievedQuestions > 0 ? Math.round((totalAchievedCorrectQuestions / totalAchievedQuestions) * 100) : 0,
      totalAchievedHours,
      totalTargetHours,
      totalAchievedQuestions,
      totalTargetQuestions,
      totalAchievedCorrectQuestions
    }

    setWeeklyProgress(progress)
  }

  // Função para avançar para a próxima semana e reajustar pesos
  const advanceWeek = () => {
    if (!confirm('Tem certeza que deseja avançar para a próxima semana? Isso irá resetar o progresso atual e reajustar os pesos das matérias.')) {
      return
    }

    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);

    setStudyData(prev => ({
      ...prev,
      subjects: prev.subjects.map(subject => {
        const progress = weeklyProgress[subject.id] || {}
        let newWeight = subject.currentWeight

        // Lógica de reajuste de peso:
        // Se o progresso de horas foi baixo, aumenta o peso.
        // Se o progresso de horas foi alto, diminui o peso.
        // O mesmo para questões.
        // Considerar também o peso inicial para não desviar muito.

        // Ajuste baseado em horas
        if (progress.hoursProgress < 70) {
          newWeight = Math.min(10, newWeight + 1) // Aumenta peso se não atingiu a meta de horas
        } else if (progress.hoursProgress > 90) {
          newWeight = Math.max(1, newWeight - 1) // Diminui peso se superou a meta de horas
        }

        // Ajuste baseado em questões (se houver meta de questões)
        if (subject.questionsPerWeek > 0) {
          if (progress.questionsProgress < 70) {
            newWeight = Math.min(10, newWeight + 1)
          } else if (progress.questionsProgress > 90) {
            newWeight = Math.max(1, newWeight - 1)
          }

          // Ajuste baseado na taxa de acertos
          if (progress.correctQuestionsRate < 70) {
            newWeight = Math.min(10, newWeight + 1);
          } else if (progress.correctQuestionsRate > 90) {
            newWeight = Math.max(1, newWeight - 1);
          }
        }

        // Ajuste baseado na prioridade (se houver prova próxima)
        if (subject.examDate) {
          const examDate = new Date(subject.examDate);
          const diffTime = Math.abs(examDate - nextWeek);
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          if (diffDays <= 30 && progress.hoursProgress < 100) { // Se a prova está próxima e o estudo não está em dia
            newWeight = Math.min(10, newWeight + 2); // Aumenta mais o peso
          }
        }

        // Adicionar revisões espaçadas
        const newRevisions = [...subject.revisions];
        // Adiciona revisão para 1 dia depois (próxima semana)
        newRevisions.push({ type: '1-day', date: nextWeek.toISOString().split('T')[0], done: false });
        // Adiciona revisão para 7 dias depois (duas semanas à frente)
        const sevenDaysLater = new Date(nextWeek);
        sevenDaysLater.setDate(nextWeek.getDate() + 7);
        newRevisions.push({ type: '7-day', date: sevenDaysLater.toISOString().split('T')[0], done: false });
        // Adiciona revisão para 30 dias depois (cinco semanas à frente)
        const thirtyDaysLater = new Date(nextWeek);
        thirtyDaysLater.setDate(nextWeek.getDate() + 30);
        newRevisions.push({ type: '30-day', date: thirtyDaysLater.toISOString().split('T')[0], done: false });

        return {
          ...subject,
          currentWeight: newWeight,
          lastWeekHoursStudied: subject.hoursStudied,
          lastWeekQuestionsDone: subject.questionsDone,
          lastWeekQuestionsCorrect: subject.questionsCorrect,
          hoursStudied: 0, // Resetar para a próxima semana
          questionsDone: 0,  // Resetar para a próxima semana
          questionsCorrect: 0, // Resetar para a próxima semana
          revisions: newRevisions
        }
      })
    }))
    setCurrentWeekNumber(prev => prev + 1)
    console.log(`📅 Avançado para a semana ${currentWeekNumber + 1}`)
  }

  // Função para resetar progresso da semana atual
  const resetWeekProgress = () => {
    if (!confirm('Tem certeza que deseja resetar o progresso da semana atual? Esta ação não pode ser desfeita.')) {
      return
    }

    setStudyData(prev => ({
      ...prev,
      subjects: prev.subjects.map(subject => ({
        ...subject,
        hoursStudied: 0,
        questionsDone: 0,
        questionsCorrect: 0
      }))
    }))
    console.log('🔄 Progresso da semana resetado')
  }

  // Efeitos para recalcular quando dados mudam
  useEffect(() => {
    calculateWeeklyProgress()
  }, [studyData.subjects, studyData.customSchedule])

  // Recalcular progresso quando weeklyProgress muda
  useEffect(() => {
    if (studyData.subjects.length > 0) {
      calculateWeeklyProgress()
    }
  }, [studyData])

  const getWeightColor = (weight) => {
    if (weight <= 3) return 'bg-green-500' // Maior domínio
    if (weight <= 6) return 'bg-yellow-500' // Médio domínio
    return 'bg-red-500' // Menor domínio
  }

  const getProgressColor = (progress) => {
    if (progress >= 80) return 'bg-green-500'
    if (progress >= 60) return 'bg-yellow-500'
    return 'bg-red-500'
  }

  const getHourBlockColor = (subjectId) => {
    const subject = studyData.subjects.find(s => s.id === subjectId);
    if (!subject) return 'bg-gray-200';
    const progress = weeklyProgress[subject.id];
    if (!progress) return 'bg-gray-200';

    if (progress.hoursProgress >= 80) return 'bg-green-300';
    if (progress.hoursProgress >= 60) return 'bg-yellow-300';
    return 'bg-red-300';
  }

  const handleScheduleBlockChange = (day, blockIndex, field, value) => {
    setStudyData(prev => {
      const newCustomSchedule = { ...prev.customSchedule };
      const newDaySchedule = [...newCustomSchedule[day]];
      newDaySchedule[blockIndex] = { ...newDaySchedule[blockIndex], [field]: value };
      newCustomSchedule[day] = newDaySchedule;
      return { ...prev, customSchedule: newCustomSchedule };
    });
  };

  const addScheduleBlock = (day) => {
    setStudyData(prev => {
      const newCustomSchedule = { ...prev.customSchedule };
      newCustomSchedule[day] = [...newCustomSchedule[day], { subjectId: '', hours: 0.5 }];
      return { ...prev, customSchedule: newCustomSchedule };
    });
  };

  const removeScheduleBlock = (day, blockIndex) => {
    setStudyData(prev => {
      const newCustomSchedule = { ...prev.customSchedule };
      newCustomSchedule[day] = newCustomSchedule[day].filter((_, i) => i !== blockIndex);
      return { ...prev, customSchedule: newCustomSchedule };
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-3">
            <BookOpen className="text-blue-600" />
            Organizador de Estudos
          </h1>
          <p className="text-gray-600 text-lg">Gerencie seu ciclo de estudos semanais de forma inteligente</p>
          <Badge className="mt-2 text-lg">Semana: {currentWeekNumber}</Badge>
        </div>

        <Tabs defaultValue="config" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="config" className="flex items-center gap-2">
              <Target className="w-4 h-4" />
              Configuração
            </TabsTrigger>
            <TabsTrigger value="schedule" className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Cronograma
            </TabsTrigger>
            <TabsTrigger value="progress" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Progresso
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              Análise
            </TabsTrigger>
          </TabsList>

          <TabsContent value="config" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Configurações de Horas Diárias */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    Horas de Estudo por Dia
                  </CardTitle>
                  <CardDescription>
                    Defina quantas horas você pretende estudar em cada dia da semana.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {daysOfWeek.map(day => (
                    <div key={day}>
                      <Label htmlFor={`dailyHours-${day}`}>Horas para {day}</Label>
                      <Input
                        id={`dailyHours-${day}`}
                        type="number"
                        step="0.5"
                        value={studyData.dailyHours[day]}
                        onChange={(e) => setStudyData(prev => ({
                          ...prev,
                          dailyHours: {
                            ...prev.dailyHours,
                            [day]: parseFloat(e.target.value) || 0
                          }
                        }))}
                        className="mt-1"
                      />
                    </div>
                  ))}
                  <div className="mt-4">
                    <Label>Total de Horas Semanais Disponíveis</Label>
                    <Input type="number" value={studyData.weeklyHours} readOnly className="mt-1 bg-gray-100" />
                  </div>
                </CardContent>
              </Card>

              {/* Adicionar Nova Matéria */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Plus className="w-5 h-5 text-green-600" />
                    Adicionar Matéria
                  </CardTitle>
                  <CardDescription>
                    Configure uma nova matéria para seu ciclo de estudos
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div>
                      <Label htmlFor="subjectName">Nome da Matéria</Label>
                      <Input
                        id="subjectName"
                        value={newSubject.name}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Ex: Matemática, Português"
                      />
                    </div>
                    <div>
                      <Label htmlFor="knowledgeLevel">Nível de Conhecimento (1=Domino, 10=Não sei nada)</Label>
                      <Input
                        id="knowledgeLevel"
                        type="number"
                        min="1"
                        max="10"
                        value={newSubject.knowledgeLevel}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, knowledgeLevel: parseInt(e.target.value) || 1 }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="difficulty">Dificuldade da Matéria (1=Fácil, 10=Difícil)</Label>
                      <Input
                        id="difficulty"
                        type="number"
                        min="1"
                        max="10"
                        value={newSubject.difficulty}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, difficulty: parseInt(e.target.value) || 1 }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="minHoursPerWeek">Tempo Mínimo por Semana (horas)</Label>
                      <Input
                        id="minHoursPerWeek"
                        type="number"
                        step="0.5"
                        value={newSubject.minHoursPerWeek}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, minHoursPerWeek: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="maxHoursPerWeek">Tempo Máximo por Semana (horas)</Label>
                      <Input
                        id="maxHoursPerWeek"
                        type="number"
                        step="0.5"
                        value={newSubject.maxHoursPerWeek}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, maxHoursPerWeek: parseFloat(e.target.value) || 0 }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="questionsPerWeek">Meta de Questões por Semana</Label>
                      <Input
                        id="questionsPerWeek"
                        type="number"
                        value={newSubject.questionsPerWeek}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, questionsPerWeek: parseInt(e.target.value) || 0 }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="priority">Prioridade (1=Baixa, 10=Alta)</Label>
                      <Input
                        id="priority"
                        type="number"
                        min="1"
                        max="10"
                        value={newSubject.priority}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, priority: parseInt(e.target.value) || 1 }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="examDate">Data da Prova (Opcional)</Label>
                      <Input
                        id="examDate"
                        type="date"
                        value={newSubject.examDate}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, examDate: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="startDate">Data de Início do Estudo</Label>
                      <Input
                        id="startDate"
                        type="date"
                        value={newSubject.startDate}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, startDate: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="endDate">Data de Fim do Estudo</Label>
                      <Input
                        id="endDate"
                        type="date"
                        value={newSubject.endDate}
                        onChange={(e) => setNewSubject(prev => ({ ...prev, endDate: e.target.value }))}
                      />
                    </div>
                  </div>
                  <Button onClick={addSubject} className="w-full mt-4">
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Matéria
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Lista de Matérias */}
            {studyData.subjects.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Matérias Configuradas</CardTitle>
                  <CardDescription>
                    Suas matérias e seus pesos calculados automaticamente
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {studyData.subjects.map((subject) => (
                      <div key={subject.id} className="flex items-center justify-between p-3 border rounded-md bg-gray-50">
                        <div>
                          <h3 className="font-semibold text-lg">{subject.name}</h3>
                          <p className="text-sm text-gray-600">
                            Conhecimento: {subject.knowledgeLevel}/10 | Dificuldade: {subject.difficulty}/10
                          </p>
                          <p className="text-sm text-gray-600">
                            Min: {subject.minHoursPerWeek}h | Max: {subject.maxHoursPerWeek}h | Questões: {subject.questionsPerWeek}
                          </p>
                          <p className="text-sm text-gray-600">
                            Prioridade: {subject.priority}/10
                            {subject.examDate && ` | Prova: ${new Date(subject.examDate).toLocaleDateString()}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getWeightColor(subject.currentWeight)}>
                            Peso Atual: {subject.currentWeight}
                          </Badge>
                          <Button variant="ghost" size="icon" onClick={() => removeSubject(subject.id)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="schedule" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-blue-600" />
                  Cronograma Semanal
                </CardTitle>
                <CardDescription>
                  Edite seu cronograma de estudos para cada dia da semana em blocos de 30 minutos.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {daysOfWeek.map(day => (
                  <div key={day} className="border p-4 rounded-md bg-gray-50">
                    <h4 className="font-semibold text-lg mb-2">{day} ({studyData.dailyHours[day]}h disponíveis)</h4>
                    <div className="space-y-2">
                      {studyData.customSchedule[day].map((block, blockIndex) => (
                        <div key={blockIndex} className="flex items-center gap-2">
                          <select
                            value={block.subjectId}
                            onChange={(e) => handleScheduleBlockChange(day, blockIndex, 'subjectId', parseInt(e.target.value))}
                            className="flex-grow p-2 border rounded-md"
                          >
                            <option value="">Selecionar Matéria</option>
                            {studyData.subjects.map(subject => (
                              <option key={subject.id} value={subject.id}>
                                {subject.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={block.hours}
                            onChange={(e) => handleScheduleBlockChange(day, blockIndex, 'hours', parseFloat(e.target.value))}
                            className="p-2 border rounded-md"
                          >
                            {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10].map(h => (
                              <option key={h} value={h}>{h}h</option>
                            ))}
                          </select>
                          <Button variant="ghost" size="icon" onClick={() => removeScheduleBlock(day, blockIndex)}>
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      ))}
                      <Button onClick={() => addScheduleBlock(day)} className="w-full mt-2">
                        <Plus className="w-4 h-4 mr-2" />
                        Adicionar Bloco
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="progress" className="space-y-6">
            {studyData.subjects.length > 0 ? (
              <div className="space-y-4">
                <Card className="border-2 border-blue-500 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between text-xl text-blue-700">
                      <span>Progresso Geral da Semana</span>
                      <div className="flex gap-2">
                        <Badge className={getProgressColor(weeklyProgress.overall?.hoursProgress)}>
                          {weeklyProgress.overall?.hoursProgress || 0}% horas
                        </Badge>
                        <Badge className={getProgressColor(weeklyProgress.overall?.questionsProgress)}>
                          {weeklyProgress.overall?.questionsProgress || 0}% questões
                        </Badge>
                        <Badge className={getProgressColor(weeklyProgress.overall?.correctQuestionsRate)}>
                          {weeklyProgress.overall?.correctQuestionsRate || 0}% acertos
                        </Badge>
                      </div>
                    </CardTitle>
                    <CardDescription>
                      Visão geral do seu desempenho nesta semana.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Horas totais estudadas</span>
                        <span>{weeklyProgress.overall?.totalAchievedHours || 0}h / {weeklyProgress.overall?.totalTargetHours || 0}h</span>
                      </div>
                      <Progress value={weeklyProgress.overall?.hoursProgress || 0} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Questões totais resolvidas</span>
                        <span>{weeklyProgress.overall?.totalAchievedQuestions || 0} / {weeklyProgress.overall?.totalTargetQuestions || 0}</span>
                      </div>
                      <Progress value={weeklyProgress.overall?.questionsProgress || 0} className="h-2" />
                    </div>
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Questões corretas</span>
                        <span>{weeklyProgress.overall?.totalAchievedCorrectQuestions || 0} / {weeklyProgress.overall?.totalAchievedQuestions || 0}</span>
                      </div>
                      <Progress value={weeklyProgress.overall?.correctQuestionsRate || 0} className="h-2" />
                    </div>
                    <Separator />
                    <div className="grid grid-cols-2 gap-2">
                      <Button onClick={resetWeekProgress} variant="outline" className="text-orange-600 border-orange-600 hover:bg-orange-50">
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Resetar Semana
                      </Button>
                      <Button onClick={advanceWeek} className="bg-blue-600 hover:bg-blue-700 text-white">
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Avançar Semana
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {studyData.subjects.map((subject) => {
                  const progress = weeklyProgress[subject.id] || {}
                  return (
                    <Card key={subject.id}>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <span>{subject.name}</span>
                          <div className="flex gap-2">
                            <Badge className={getProgressColor(progress.hoursProgress)}>
                              {progress.hoursProgress || 0}% horas
                            </Badge>
                            <Badge className={getProgressColor(progress.questionsProgress)}>
                              {progress.questionsProgress || 0}% questões
                            </Badge>
                            <Badge className={getProgressColor(progress.correctQuestionsRate)}>
                              {progress.correctQuestionsRate || 0}% acertos
                            </Badge>
                          </div>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <div className="flex justify-between text-sm mb-2">
                            <span>Horas estudadas</span>
                            <span>{progress.studiedHours || 0}h / {progress.targetHours || 0}h</span>
                          </div>
                          <Progress value={progress.hoursProgress || 0} className="h-2" />
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-2">
                            <span>Questões resolvidas</span>
                            <span>{progress.doneQuestions || 0} / {progress.targetQuestions || 0}</span>
                          </div>
                          <Progress value={progress.questionsProgress || 0} className="h-2" />
                        </div>
                        <div>
                          <div className="flex justify-between text-sm mb-2">
                            <span>Questões corretas</span>
                            <span>{progress.correctQuestions || 0} / {progress.doneQuestions || 0}</span>
                          </div>
                          <Progress value={progress.correctQuestionsRate || 0} className="h-2" />
                        </div>
                        <Separator />
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <Label htmlFor={`hours-${subject.id}`}>Horas estudadas</Label>
                            <Input
                              id={`hours-${subject.id}`}
                              type="number"
                              step="0.5"
                              placeholder="0"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  const hours = parseFloat(e.target.value) || 0
                                  const questionsInput = document.getElementById(`questions-${subject.id}`)
                                  const correctInput = document.getElementById(`correct-${subject.id}`)
                                  const questions = parseInt(questionsInput.value) || 0
                                  const correct = parseInt(correctInput.value) || 0
                                  logStudyProgress(subject.id, hours, questions, correct)
                                  e.target.value = ''
                                  questionsInput.value = ''
                                  correctInput.value = ''
                                }
                              }}
                            />
                          </div>
                          <div>
                            <Label htmlFor={`questions-${subject.id}`}>Questões feitas</Label>
                            <Input
                              id={`questions-${subject.id}`}
                              type="number"
                              placeholder="0"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  const hoursInput = document.getElementById(`hours-${subject.id}`)
                                  const correctInput = document.getElementById(`correct-${subject.id}`)
                                  const hours = parseFloat(hoursInput.value) || 0
                                  const questions = parseInt(e.target.value) || 0
                                  const correct = parseInt(correctInput.value) || 0
                                  logStudyProgress(subject.id, hours, questions, correct)
                                  e.target.value = ''
                                  hoursInput.value = ''
                                  correctInput.value = ''
                                }
                              }}
                            />
                          </div>
                          <div>
                            <Label htmlFor={`correct-${subject.id}`}>Questões corretas</Label>
                            <Input
                              id={`correct-${subject.id}`}
                              type="number"
                              placeholder="0"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  const hoursInput = document.getElementById(`hours-${subject.id}`)
                                  const questionsInput = document.getElementById(`questions-${subject.id}`)
                                  const hours = parseFloat(hoursInput.value) || 0
                                  const questions = parseInt(questionsInput.value) || 0
                                  const correct = parseInt(e.target.value) || 0
                                  logStudyProgress(subject.id, hours, questions, correct)
                                  e.target.value = ''
                                  hoursInput.value = ''
                                  questionsInput.value = ''
                                }
                              }}
                            />
                          </div>
                        </div>
                        <Button 
                          onClick={() => {
                            const hoursInput = document.getElementById(`hours-${subject.id}`)
                            const questionsInput = document.getElementById(`questions-${subject.id}`)
                            const correctInput = document.getElementById(`correct-${subject.id}`)
                            const hours = parseFloat(hoursInput.value) || 0
                            const questions = parseInt(questionsInput.value) || 0
                            const correct = parseInt(correctInput.value) || 0
                            if (hours > 0 || questions > 0) {
                              logStudyProgress(subject.id, hours, questions, correct)
                              hoursInput.value = ''
                              questionsInput.value = ''
                              correctInput.value = ''
                            }
                          }}
                          className="w-full mt-2"
                          variant="outline"
                        >
                          Registrar Progresso
                        </Button>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <BarChart3 className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">
                    Nenhum progresso para acompanhar
                  </h3>
                  <p className="text-gray-500">
                    Adicione matérias na aba de configuração para acompanhar seu progresso
                  </p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Resumo Semanal</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Total de matérias:</span>
                      <span className="font-semibold">{studyData.subjects.length}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Horas planejadas:</span>
                      <span className="font-semibold">{weeklyProgress.overall?.totalTargetHours || 0}h</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Horas estudadas:</span>
                      <span className="font-semibold">
                        {weeklyProgress.overall?.totalAchievedHours || 0}h
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>% Horas atingidas:</span>
                      <span className="font-semibold">
                        {weeklyProgress.overall?.hoursProgress || 0}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Feedback e Sugestões</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm text-gray-700">
                    {studyData.subjects.map(subject => {
                      const progress = weeklyProgress[subject.id] || {};
                      const targetHours = Object.values(studyData.customSchedule).reduce((sum, daySchedule) => {
                        return sum + daySchedule.filter(block => block.subjectId === subject.id).reduce((subSum, block) => subSum + block.hours, 0);
                      }, 0);

                      let feedback = [];

                      if (progress.studiedHours < targetHours * 0.7) {
                        feedback.push(`Atenção em ${subject.name}: Você estudou apenas ${progress.studiedHours}h de ${targetHours}h planejadas. Considere dedicar mais tempo.`);
                      }
                      if (subject.questionsPerWeek > 0 && progress.questionsProgress < 70) {
                        feedback.push(`Atenção em ${subject.name}: Você fez apenas ${progress.questionsProgress}% das questões. Pratique mais!`);
                      }
                      if (subject.questionsDone > 0 && progress.correctQuestionsRate < 70) {
                        feedback.push(`Atenção em ${subject.name}: Sua taxa de acertos (${progress.correctQuestionsRate}%) está baixa. Revise o conteúdo.`);
                      }
                      if (subject.examDate) {
                        const examDate = new Date(subject.examDate);
                        const today = new Date();
                        const diffTime = Math.abs(examDate - today);
                        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                        if (diffDays <= 30) {
                          feedback.push(`ALERTA: Prova de ${subject.name} em ${diffDays} dias! Priorize a revisão.`);
                        }
                      }

                      return feedback.length > 0 ? (
                        <div key={subject.id} className="border-l-4 border-yellow-500 pl-2">
                          {feedback.map((msg, i) => <p key={i}>{msg}</p>)}
                        </div>
                      ) : null;
                    })}
                    {studyData.subjects.length === 0 && <p>Adicione matérias e registre seu progresso para receber feedback.</p>}
                    {studyData.subjects.length > 0 && studyData.subjects.every(s => {
                      const progress = weeklyProgress[s.id] || {};
                      const targetHours = Object.values(studyData.customSchedule).reduce((sum, daySchedule) => {
                        return sum + daySchedule.filter(block => block.subjectId === s.id).reduce((subSum, block) => subSum + block.hours, 0);
                      }, 0);
                      return progress.studiedHours >= targetHours * 0.7 &&
                             (s.questionsPerWeek === 0 || progress.questionsProgress >= 70) &&
                             (s.questionsDone === 0 || progress.correctQuestionsRate >= 70);
                    }) && <p>Parabéns! Você está no caminho certo. Continue assim!</p>}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Metas de Questões</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Total planejado:</span>
                      <span className="font-semibold">
                        {weeklyProgress.overall?.totalTargetQuestions || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Total resolvido:</span>
                      <span className="font-semibold">
                        {weeklyProgress.overall?.totalAchievedQuestions || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>% Questões atingidas:</span>
                      <span className="font-semibold">
                        {weeklyProgress.overall?.questionsProgress || 0}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>% Acertos:</span>
                      <span className="font-semibold">
                        {weeklyProgress.overall?.correctQuestionsRate || 0}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Heatmap for hours studied vs planned (simplified for now) */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Mapa de Calor de Horas (Planejado vs. Realizado)</CardTitle>
                <CardDescription>Verde: Acima/No alvo, Amarelo: Próximo, Vermelho: Abaixo</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-2 text-center">
                  {daysOfWeek.map(day => (
                    <div key={day} className="font-semibold text-sm">{day.substring(0, 3)}</div>
                  ))}
                  {daysOfWeek.map(day => {
                    const scheduledHours = studyData.dailyHours[day];
                    const actualHours = studyData.subjects.reduce((sum, subject) => {
                      return sum + (subject.lastWeekHoursStudied || 0);
                    }, 0); // This needs to be more granular per day, but for now, total

                    // This is a simplification. A real heatmap would track daily actual hours.
                    // For now, it compares total daily capacity vs overall weekly progress.
                    const dailyProgressRatio = studyData.weeklyHours > 0 ? (weeklyProgress.overall?.totalAchievedHours || 0) / studyData.weeklyHours : 0;
                    let bgColor = 'bg-gray-200';
                    if (dailyProgressRatio >= 0.9) bgColor = 'bg-green-400';
                    else if (dailyProgressRatio >= 0.6) bgColor = 'bg-yellow-400';
                    else if (dailyProgressRatio > 0) bgColor = 'bg-red-400';

                    return (
                      <div key={day} className={`h-10 flex items-center justify-center rounded-md ${bgColor}`}>
                        {scheduledHours}h
                      </div>
                    );
                  })}
                </div>
                <p className="text-sm text-gray-500 mt-4">
                  Nota: O mapa de calor atual mostra as horas diárias planejadas. Para um mapa de calor mais preciso,
                  seria necessário registrar as horas estudadas por dia, por matéria.
                </p>
              </CardContent>
            </Card>

            {/* Revisões Pendentes */}
            {studyData.subjects.some(s => s.revisions.length > 0) && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Revisões Pendentes</CardTitle>
                  <CardDescription>Revisões espaçadas agendadas para suas matérias.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {studyData.subjects.map(subject => (
                      subject.revisions.filter(rev => !rev.done).map((revision, index) => (
                        <div key={`${subject.id}-${index}`} className="flex items-center justify-between p-2 border rounded-md bg-blue-50">
                          <span>
                            {subject.name} - Revisão de {revision.type} ({new Date(revision.date).toLocaleDateString()})
                          </span>
                          <Button variant="outline" size="sm" onClick={() => {
                            setStudyData(prev => ({
                              ...prev,
                              subjects: prev.subjects.map(s =>
                                s.id === subject.id
                                  ? { ...s, revisions: s.revisions.map(r => r === revision ? { ...r, done: true } : r) }
                                  : s
                              )
                            }))
                          }}>
                            Marcar como feita
                          </Button>
                        </div>
                      ))
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default App

