import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button.jsx'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card.jsx'
import { Input } from '@/components/ui/input.jsx'
import { Label } from '@/components/ui/label.jsx'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs.jsx'
import { Badge } from '@/components/ui/badge.jsx'
import { Progress } from '@/components/ui/progress.jsx'
import { Separator } from '@/components/ui/separator.jsx'
import { BookOpen, Clock, Target, TrendingUp, Plus, Trash2, Calendar, BarChart3, RotateCcw } from 'lucide-react'
import './App.css'

function App() {
  const [studyData, setStudyData] = useState(() => {
    const savedData = localStorage.getItem('studyPlannerData')
    return savedData ? JSON.parse(savedData) : {
      dailyHours: 8,
      weeklyHours: 40,
      subjects: []
    }
  })

  const [newSubject, setNewSubject] = useState({
    name: '',
    weight: 5,
    questionsPerWeek: 0,
    knowledgeLevel: 5,
    difficulty: 5
  })

  const [weeklySchedule, setWeeklySchedule] = useState({})
  const [weeklyProgress, setWeeklyProgress] = useState({})
  const [currentWeekNumber, setCurrentWeekNumber] = useState(() => {
    const savedWeek = localStorage.getItem('currentWeekNumber')
    return savedWeek ? parseInt(savedWeek) : 1
  })

  const daysOfWeek = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']

  // Salvar dados no localStorage
  useEffect(() => {
    localStorage.setItem('studyPlannerData', JSON.stringify(studyData))
  }, [studyData])

  useEffect(() => {
    localStorage.setItem('currentWeekNumber', currentWeekNumber.toString())
  }, [currentWeekNumber])

  // Função para adicionar nova matéria
  const addSubject = () => {
    if (newSubject.name.trim() === '') return

    // O peso inicial é uma média ponderada dos inputs do usuário
    const initialWeight = Math.round(
      (newSubject.weight + newSubject.difficulty + (11 - newSubject.knowledgeLevel)) / 3
    )

    const subject = {
      id: Date.now(),
      name: newSubject.name,
      initialWeight: initialWeight, // Peso original do usuário
      currentWeight: initialWeight, // Peso que será ajustado
      questionsPerWeek: newSubject.questionsPerWeek,
      knowledgeLevel: newSubject.knowledgeLevel,
      difficulty: newSubject.difficulty,
      hoursStudied: 0,
      questionsDone: 0,
      lastWeekHoursStudied: 0,
      lastWeekQuestionsDone: 0
    }

    setStudyData(prev => ({
      ...prev,
      subjects: [...prev.subjects, subject]
    }))

    setNewSubject({
      name: '',
      weight: 5,
      questionsPerWeek: 0,
      knowledgeLevel: 5,
      difficulty: 5
    })
  }

  // Função para remover matéria
  const removeSubject = (id) => {
    setStudyData(prev => ({
      ...prev,
      subjects: prev.subjects.filter(subject => subject.id !== id)
    }))
  }

  // Função para calcular distribuição de horas com base no currentWeight
  const calculateHourDistribution = () => {
    if (studyData.subjects.length === 0) return {}

    const totalCurrentWeight = studyData.subjects.reduce((sum, subject) => sum + subject.currentWeight, 0)
    if (totalCurrentWeight === 0) return {}

    const distribution = {}

    studyData.subjects.forEach(subject => {
      const percentage = subject.currentWeight / totalCurrentWeight
      const hoursPerWeek = Math.round((studyData.weeklyHours * percentage) * 10) / 10
      distribution[subject.id] = hoursPerWeek
    })

    return distribution
  }

  // Função para gerar cronograma semanal
  const generateWeeklySchedule = () => {
    const distribution = calculateHourDistribution()
    const schedule = {}

    daysOfWeek.forEach(day => {
      schedule[day] = []
    })

    // Distribuir as horas por matéria uniformemente pelos dias
    Object.entries(distribution).forEach(([subjectId, totalHours]) => {
      const subject = studyData.subjects.find(s => s.id === parseInt(subjectId))
      if (!subject) return

      const hoursPerDayPerSubject = totalHours / 7

      daysOfWeek.forEach(day => {
        if (hoursPerDayPerSubject > 0.1) { // Só adiciona se for mais que 6 minutos
          schedule[day].push({
            subject: subject.name,
            hours: Math.round(hoursPerDayPerSubject * 10) / 10,
            subjectId: subject.id
          })
        }
      })
    })

    // Ajustar para que a soma das horas por dia não exceda dailyHours
    daysOfWeek.forEach(day => {
      let totalHoursToday = schedule[day].reduce((sum, session) => sum + session.hours, 0)
      if (totalHoursToday > studyData.dailyHours) {
        const ratio = studyData.dailyHours / totalHoursToday
        schedule[day] = schedule[day].map(session => ({
          ...session,
          hours: Math.round((session.hours * ratio) * 10) / 10
        }))
      }
    })

    setWeeklySchedule(schedule)
  }

  // Função para registrar horas estudadas e questões feitas
  const logStudyHours = (subjectId, hours, questions) => {
    setStudyData(prev => ({
      ...prev,
      subjects: prev.subjects.map(subject =>
        subject.id === subjectId
          ? {
              ...subject,
              hoursStudied: (subject.hoursStudied || 0) + hours,
              questionsDone: (subject.questionsDone || 0) + questions
            }
          : subject
      )
    }))
  }

  // Função para calcular progresso semanal
  const calculateWeeklyProgress = () => {
    const distribution = calculateHourDistribution()
    const progress = {}
    let totalAchievedHours = 0
    let totalTargetHours = 0
    let totalAchievedQuestions = 0
    let totalTargetQuestions = 0

    studyData.subjects.forEach(subject => {
      const targetHours = distribution[subject.id] || 0
      const studiedHours = subject.hoursStudied || 0
      const targetQuestions = subject.questionsPerWeek || 0
      const doneQuestions = subject.questionsDone || 0

      totalAchievedHours += studiedHours
      totalTargetHours += targetHours
      totalAchievedQuestions += doneQuestions
      totalTargetQuestions += targetQuestions

      progress[subject.id] = {
        hoursProgress: targetHours > 0 ? Math.round((studiedHours / targetHours) * 100) : 0,
        questionsProgress: targetQuestions > 0 ? Math.round((doneQuestions / targetQuestions) * 100) : 0,
        targetHours,
        studiedHours,
        targetQuestions,
        doneQuestions
      }
    })

    progress.overall = {
      hoursProgress: totalTargetHours > 0 ? Math.round((totalAchievedHours / totalTargetHours) * 100) : 0,
      questionsProgress: totalTargetQuestions > 0 ? Math.round((totalAchievedQuestions / totalTargetQuestions) * 100) : 0,
      totalAchievedHours,
      totalTargetHours,
      totalAchievedQuestions,
      totalTargetQuestions
    }

    setWeeklyProgress(progress)
  }

  // Função para avançar para a próxima semana e reajustar pesos
  const advanceWeek = () => {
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
        }

        // Garantir que o peso não se afaste muito do peso inicial
        // newWeight = Math.max(1, Math.min(10, newWeight)); // Já garantido pelos Math.min/max acima
        // Poderíamos adicionar uma lógica para puxar o peso de volta ao initialWeight gradualmente
        // Ex: newWeight = Math.round((newWeight * 0.8 + subject.initialWeight * 0.2));

        return {
          ...subject,
          currentWeight: newWeight,
          lastWeekHoursStudied: subject.hoursStudied,
          lastWeekQuestionsDone: subject.questionsDone,
          hoursStudied: 0, // Resetar para a próxima semana
          questionsDone: 0  // Resetar para a próxima semana
        }
      })
    }))
    setCurrentWeekNumber(prev => prev + 1)
  }

  // Efeitos para recalcular quando dados mudam
  useEffect(() => {
    generateWeeklySchedule()
  }, [studyData.subjects, studyData.dailyHours, studyData.weeklyHours])

  useEffect(() => {
    calculateWeeklyProgress()
  }, [studyData.subjects])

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
              {/* Configurações Gerais */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-blue-600" />
                    Configurações de Tempo
                  </CardTitle>
                  <CardDescription>
                    Defina suas metas de estudo diárias e semanais
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="dailyHours">Horas diárias de estudo</Label>
                    <Input
                      id="dailyHours"
                      type="number"
                      value={studyData.dailyHours}
                      onChange={(e) => setStudyData(prev => ({
                        ...prev,
                        dailyHours: parseFloat(e.target.value) || 0
                      }))}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="weeklyHours">Horas semanais de estudo</Label>
                    <Input
                      id="weeklyHours"
                      type="number"
                      value={studyData.weeklyHours}
                      onChange={(e) => setStudyData(prev => ({
                        ...prev,
                        weeklyHours: parseFloat(e.target.value) || 0
                      }))}
                      className="mt-1"
                    />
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
                  <div>
                    <Label htmlFor="subjectName">Nome da matéria</Label>
                    <Input
                      id="subjectName"
                      value={newSubject.name}
                      onChange={(e) => setNewSubject(prev => ({
                        ...prev,
                        name: e.target.value
                      }))}
                      placeholder="Ex: Matemática, História..."
                      className="mt-1"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="knowledgeLevel">Nível de conhecimento (1-10)</Label>
                      <Input
                        id="knowledgeLevel"
                        type="number"
                        min="1"
                        max="10"
                        value={newSubject.knowledgeLevel}
                        onChange={(e) => setNewSubject(prev => ({
                          ...prev,
                          knowledgeLevel: parseInt(e.target.value) || 5
                        }))}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="difficulty">Dificuldade (1-10)</Label>
                      <Input
                        id="difficulty"
                        type="number"
                        min="1"
                        max="10"
                        value={newSubject.difficulty}
                        onChange={(e) => setNewSubject(prev => ({
                          ...prev,
                          difficulty: parseInt(e.target.value) || 5
                        }))}
                        className="mt-1"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="questionsPerWeek">Questões por semana</Label>
                    <Input
                      id="questionsPerWeek"
                      type="number"
                      value={newSubject.questionsPerWeek}
                      onChange={(e) => setNewSubject(prev => ({
                        ...prev,
                        questionsPerWeek: parseInt(e.target.value) || 0
                      }))}
                      className="mt-1"
                    />
                  </div>
                  <Button onClick={addSubject} className="w-full">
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
                      <div key={subject.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-4">
                          <div>
                            <h3 className="font-semibold">{subject.name}</h3>
                            <p className="text-sm text-gray-600">
                              Conhecimento: {subject.knowledgeLevel}/10 | Dificuldade: {subject.difficulty}/10
                            </p>
                          </div>
                          <Badge className={`${getWeightColor(subject.currentWeight)} text-white`}>
                            Peso Atual: {subject.currentWeight}
                          </Badge>
                        </div>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => removeSubject(subject.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="schedule" className="space-y-6">
            {Object.keys(weeklySchedule).length > 0 ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                {daysOfWeek.map((day) => (
                  <Card key={day}>
                    <CardHeader>
                      <CardTitle className="text-lg">{day}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {weeklySchedule[day]?.length > 0 ? (
                        <div className="space-y-2">
                          {weeklySchedule[day].map((session, index) => (
                            <div key={index} className="p-3 bg-blue-50 rounded-lg">
                              <div className="flex justify-between items-center">
                                <span className="font-medium">{session.subject}</span>
                                <Badge variant="secondary">
                                  {session.hours}h
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gray-500 text-center py-4">Nenhum estudo programado</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">
                    Nenhum cronograma gerado
                  </h3>
                  <p className="text-gray-500">
                    Adicione matérias na aba de configuração para gerar seu cronograma semanal
                  </p>
                </CardContent>
              </Card>
            )}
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
                    <Separator />
                    <Button onClick={advanceWeek} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                      <RotateCcw className="w-4 h-4 mr-2" />
                      Avançar para Próxima Semana e Reajustar
                    </Button>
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
                        <Separator />
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor={`hours-${subject.id}`}>Registrar horas estudadas</Label>
                            <Input
                              id={`hours-${subject.id}`}
                              type="number"
                              step="0.5"
                              placeholder="0"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  const hours = parseFloat(e.target.value) || 0
                                  const questionsInput = document.getElementById(`questions-${subject.id}`)
                                  const questions = parseInt(questionsInput.value) || 0
                                  logStudyHours(subject.id, hours, questions)
                                  e.target.value = ''
                                  questionsInput.value = ''
                                }
                              }}
                            />
                          </div>
                          <div>
                            <Label htmlFor={`questions-${subject.id}`}>Registrar questões feitas</Label>
                            <Input
                              id={`questions-${subject.id}`}
                              type="number"
                              placeholder="0"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter') {
                                  const hoursInput = document.getElementById(`hours-${subject.id}`)
                                  const hours = parseFloat(hoursInput.value) || 0
                                  const questions = parseInt(e.target.value) || 0
                                  logStudyHours(subject.id, hours, questions)
                                  e.target.value = ''
                                  hoursInput.value = ''
                                }
                              }}
                            />
                          </div>
                        </div>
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
                  <CardTitle className="text-lg">Distribuição de Tempo (Próxima Semana)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {Object.entries(calculateHourDistribution()).map(([subjectId, hours]) => {
                      const subject = studyData.subjects.find(s => s.id === parseInt(subjectId))
                      return (
                        <div key={subjectId} className="flex justify-between">
                          <span className="truncate">{subject?.name}</span>
                          <span className="font-semibold">{hours}h</span>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Meta de Questões</CardTitle>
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
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

export default App
