import { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  alterarSenhaUsuario,
  buscarAlunosDaAula,
  buscarAulas,
  buscarMinhasAulas,
  buscarUsuario,
  buscarUsuarioPorNome,
  cadastrarUsuario,
  cancelarReserva,
  criarAula,
  editarAula,
  excluirAula,
  inicializarBanco,
  removerAlunoDaAula,
  reservarAula,
} from '../database/database';

type Usuario = {
  id: number;
  usuario: string;
  tipo: string;
};

type Aula = {
  id: number;
  dia: string;
  data: string;
  horario: string;
  vagas: number;
  capacidade: number;
};

type Aluno = {
  id: number;
  usuario: string;
};

function obterDataHoje() {
  const hoje = new Date();

  return `${hoje.getFullYear()}-${String(
    hoje.getMonth() + 1
  ).padStart(2, '0')}-${String(
    hoje.getDate()
  ).padStart(2, '0')}`;
}

export default function Index() {
  const [usuarioAtual, setUsuarioAtual] =
    useState<Usuario | null>(null);

  const [tela, setTela] = useState<
    'login' | 'cadastro' | 'recuperar' | 'aluno' | 'admin'
  >('login');

  const [usuario, setUsuario] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [confirmarSenha, setConfirmarSenha] =
    useState('');

  const [usuarioRecuperacao, setUsuarioRecuperacao] =
    useState('');
  const [novaSenha, setNovaSenha] =
    useState('');
  const [confirmarNovaSenha, setConfirmarNovaSenha] =
    useState('');

  const [aulas, setAulas] = useState<Aula[]>([]);
  const [minhasAulas, setMinhasAulas] =
    useState<Aula[]>([]);

  const [alunosPorAula, setAlunosPorAula] =
    useState<Record<number, Aluno[]>>({});

  const [dataAula, setDataAula] = useState('');
  const [horario, setHorario] = useState('');
  const [quantidadeAlunos, setQuantidadeAlunos] =
    useState('');

  const [aulaEditando, setAulaEditando] =
    useState<number | null>(null);

  const [mesCalendario, setMesCalendario] =
    useState(() => new Date());

  const [dataSelecionada, setDataSelecionada] =
    useState(() => obterDataHoje());

  useEffect(() => {
    inicializarBanco();
  }, []);

  // ==============================
  // CARREGAR AULAS
  // ==============================

  async function carregarAulas() {
    const resultado = await buscarAulas();

    setAulas(resultado);

    if (usuarioAtual?.tipo === 'admin') {
      await carregarAlunosDeTodasAsAulas(resultado);
    }
  }

  async function carregarAlunosDeTodasAsAulas(
    listaAulas: Aula[]
  ) {
    const novoMapa: Record<number, Aluno[]> = {};

    for (const aula of listaAulas) {
      const alunos =
        await buscarAlunosDaAula(aula.id);

      novoMapa[aula.id] = alunos;
    }

    setAlunosPorAula(novoMapa);
  }

  async function carregarMinhasAulas(
    usuarioId: number
  ) {
    const resultado =
      await buscarMinhasAulas(usuarioId);

    setMinhasAulas(resultado);
  }

  // ==============================
  // NAVEGAÇÃO
  // ==============================

  function voltarParaLogin() {
    setUsuarioAtual(null);
    setUsuario('');
    setSenha('');
    setMostrarSenha(false);
    setConfirmarSenha('');

    setUsuarioRecuperacao('');
    setNovaSenha('');
    setConfirmarNovaSenha('');

    setAlunosPorAula({});

    limparFormularioAula();

    setTela('login');
  }

  function voltarParaTelaAnterior() {
    if (tela === 'cadastro') {
      setUsuario('');
      setSenha('');
      setMostrarSenha(false);
      setConfirmarSenha('');
      setTela('login');
      return;
    }

    if (tela === 'recuperar') {
      setUsuarioRecuperacao('');
      setNovaSenha('');
      setConfirmarNovaSenha('');
      setMostrarSenha(false);
      setTela('login');
      return;
    }

    voltarParaLogin();
  }

  function renderMedidorVagas(aula: Aula) {
    const ocupadas = Math.max(
      0,
      aula.capacidade - aula.vagas
    );

    const capacidade = Math.max(
      1,
      aula.capacidade
    );

    return (
      <View style={styles.capacityContainer}>
        <Text style={styles.capacityText}>
          {ocupadas} / {capacidade} alunos
        </Text>

        <Text style={styles.studentsText}>
          {aula.vagas}{' '}
          {aula.vagas === 1
            ? 'vaga'
            : 'vagas'}{' '}
          disponíveis
        </Text>
      </View>
    );
  }

  // ==============================
  // LOGIN
  // ==============================

  async function fazerLogin() {
    if (!usuario.trim() || !senha.trim()) {
      Alert.alert(
        'Atenção',
        'Preencha usuário e senha.'
      );
      return;
    }

    try {
      const usuarioEncontrado =
        await buscarUsuarioPorNome(
          usuario.trim()
        );

      if (!usuarioEncontrado) {
        Alert.alert(
          'Conta não encontrada',
          'Esse usuário não está cadastrado.'
        );
        return;
      }

      const login = await buscarUsuario(
        usuario.trim(),
        senha
      );

      if (!login) {
        Alert.alert(
          'Senha incorreta',
          'A senha informada está incorreta.'
        );
        return;
      }

      const usuarioLogado: Usuario = {
        id: login.id,
        usuario: login.usuario,
        tipo: login.tipo,
      };

      setUsuarioAtual(usuarioLogado);
      setUsuario('');
      setSenha('');
      setMostrarSenha(false);

      const aulasAtuais =
        await buscarAulas();

      setAulas(aulasAtuais);

      if (login.tipo === 'admin') {
        await carregarAlunosDeTodasAsAulas(
          aulasAtuais
        );

        setTela('admin');
      } else {
        await carregarMinhasAulas(login.id);

        setTela('aluno');
      }
    } catch (erro) {
      Alert.alert(
        'Erro',
        'Não foi possível realizar o login.'
      );
    }
  }

  // ==============================
  // RECUPERAÇÃO DE SENHA
  // ==============================

  async function recuperarSenha() {
    if (
      !usuarioRecuperacao.trim() ||
      !novaSenha.trim() ||
      !confirmarNovaSenha.trim()
    ) {
      Alert.alert(
        'Atenção',
        'Preencha todos os campos.'
      );
      return;
    }

    if (novaSenha !== confirmarNovaSenha) {
      Alert.alert(
        'Atenção',
        'As novas senhas não são iguais.'
      );
      return;
    }

    try {
      const usuarioEncontrado =
        await buscarUsuarioPorNome(
          usuarioRecuperacao.trim()
        );

      if (!usuarioEncontrado) {
        Alert.alert(
          'Conta não encontrada',
          'Esse usuário não está cadastrado.'
        );
        return;
      }

      if (usuarioEncontrado.tipo === 'admin') {
        Alert.alert(
          'Ação não permitida',
          'A senha do administrador não pode ser alterada por esta opção.'
        );
        return;
      }

      await alterarSenhaUsuario(
        usuarioRecuperacao.trim(),
        novaSenha
      );

      Alert.alert(
        'Senha alterada',
        'Sua senha foi alterada com sucesso.'
      );

      setUsuarioRecuperacao('');
      setNovaSenha('');
      setConfirmarNovaSenha('');
      setMostrarSenha(false);
      setTela('login');
    } catch (erro) {
      Alert.alert(
        'Erro',
        'Não foi possível alterar a senha.'
      );
    }
  }

  // ==============================
  // CADASTRO
  // ==============================

  async function fazerCadastro() {
    if (!usuario.trim() || !senha.trim()) {
      Alert.alert(
        'Atenção',
        'Preencha usuário e senha.'
      );
      return;
    }

    if (senha !== confirmarSenha) {
      Alert.alert(
        'Atenção',
        'As senhas não são iguais.'
      );
      return;
    }

    if (
      usuario.trim().toLowerCase() ===
      'admin'
    ) {
      Alert.alert(
        'Usuário inválido',
        'Esse nome de usuário não pode ser utilizado.'
      );
      return;
    }

    try {
      await cadastrarUsuario(
        usuario.trim(),
        senha
      );

      Alert.alert(
        'Cadastro realizado',
        'Sua conta foi criada com sucesso.'
      );

      setUsuario('');
      setSenha('');
      setMostrarSenha(false);
      setConfirmarSenha('');
      setTela('login');
    } catch (erro) {
      Alert.alert(
        'Erro',
        'Esse usuário já existe.'
      );
    }
  }

  // ==============================
  // RESERVA
  // ==============================

  async function fazerReserva(
    aulaId: number
  ) {
    if (!usuarioAtual) {
      return;
    }

    try {
      await reservarAula(
        usuarioAtual.id,
        aulaId
      );

      const aulasAtualizadas =
        await buscarAulas();

      setAulas(aulasAtualizadas);

      await carregarMinhasAulas(
        usuarioAtual.id
      );

      Alert.alert(
        'Reserva realizada',
        'A aula foi reservada com sucesso.'
      );
    } catch (erro: any) {
      if (
        erro?.message === 'SEM_VAGAS'
      ) {
        Alert.alert(
          'Sem vagas',
          'Essa aula não possui mais vagas.'
        );
      } else if (
        erro?.message ===
        'RESERVA_EXISTENTE'
      ) {
        Alert.alert(
          'Atenção',
          'Você já está inscrito nessa aula.'
        );
      } else {
        Alert.alert(
          'Erro',
          'Não foi possível realizar a reserva.'
        );
      }
    }
  }

  function confirmarCancelamentoReserva(
    aulaId: number
  ) {
    Alert.alert(
      'Cancelar reserva',
      'Tem certeza que deseja cancelar esta reserva?',
      [
        {
          text: 'Voltar',
          style: 'cancel',
        },
        {
          text: 'Cancelar reserva',
          style: 'destructive',
          onPress: () =>
            fazerCancelamento(aulaId),
        },
      ]
    );
  }

  async function fazerCancelamento(
    aulaId: number
  ) {
    if (!usuarioAtual) {
      return;
    }

    try {
      await cancelarReserva(
        usuarioAtual.id,
        aulaId
      );

      const aulasAtualizadas =
        await buscarAulas();

      setAulas(aulasAtualizadas);

      await carregarMinhasAulas(
        usuarioAtual.id
      );

      Alert.alert(
        'Reserva cancelada',
        'Sua reserva foi cancelada.'
      );
    } catch (erro) {
      Alert.alert(
        'Erro',
        'Não foi possível cancelar a reserva.'
      );
    }
  }

  // ==============================
  // ADMIN
  // ==============================

  function limparFormularioAula() {
    setDataAula(
      formatarData(dataSelecionada)
    );

    setHorario('');
    setQuantidadeAlunos('');
    setAulaEditando(null);
  }

  function converterDataParaBanco(
    dataDigitada: string
  ) {
    const partes =
      dataDigitada.trim().split('/');

    if (partes.length !== 3) {
      return null;
    }

    const [dia, mes, ano] = partes;

    if (
      !/^\d{2}$/.test(dia) ||
      !/^\d{2}$/.test(mes) ||
      !/^\d{4}$/.test(ano)
    ) {
      return null;
    }

    const data = new Date(
      Number(ano),
      Number(mes) - 1,
      Number(dia)
    );

    if (
      data.getFullYear() !== Number(ano) ||
      data.getMonth() !==
        Number(mes) - 1 ||
      data.getDate() !== Number(dia)
    ) {
      return null;
    }

    return `${ano}-${mes}-${dia}`;
  }

  function formatarData(data: string) {
    if (!data) {
      return '';
    }

    const partes = data.split('-');

    if (partes.length !== 3) {
      return data;
    }

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
  }

  function obterDiaDaSemana(data: string) {
    if (!data) {
      return '';
    }

    const [ano, mes, dia] =
      data.split('-').map(Number);

    const dataObj = new Date(
      ano,
      mes - 1,
      dia
    );

    const dias = [
      'Domingo',
      'Segunda-feira',
      'Terça-feira',
      'Quarta-feira',
      'Quinta-feira',
      'Sexta-feira',
      'Sábado',
    ];

    return dias[dataObj.getDay()];
  }

  function mudarMesCalendario(
    direcao: number
  ) {
    setMesCalendario(
      (mesAtual) =>
        new Date(
          mesAtual.getFullYear(),
          mesAtual.getMonth() +
            direcao,
          1
        )
    );
  }

  function selecionarData(data: string) {
    setDataSelecionada(data);
    setDataAula(formatarData(data));
  }

  function irParaHoje() {
    const hoje = new Date();

    selecionarData(
      obterDataHoje()
    );

    setMesCalendario(
      new Date(
        hoje.getFullYear(),
        hoje.getMonth(),
        1
      )
    );
  }

  function obterNomeMes(data: Date) {
    return data.toLocaleDateString(
      'pt-BR',
      {
        month: 'long',
        year: 'numeric',
      }
    );
  }

  function gerarDiasDoCalendario() {
    const ano =
      mesCalendario.getFullYear();

    const mes =
      mesCalendario.getMonth();

    const primeiroDia =
      new Date(
        ano,
        mes,
        1
      ).getDay();

    const quantidadeDias =
      new Date(
        ano,
        mes + 1,
        0
      ).getDate();

    const dias: Array<
      string | null
    > = [];

    for (
      let i = 0;
      i < primeiroDia;
      i++
    ) {
      dias.push(null);
    }

    for (
      let dia = 1;
      dia <= quantidadeDias;
      dia++
    ) {
      dias.push(
        `${ano}-${String(
          mes + 1
        ).padStart(2, '0')}-${String(
          dia
        ).padStart(2, '0')}`
      );
    }

    return dias;
  }

  function renderCalendario() {
    const dias =
      gerarDiasDoCalendario();

    const diasSemana = [
      'D',
      'S',
      'T',
      'Q',
      'Q',
      'S',
      'S',
    ];

    return (
      <View style={styles.calendarCard}>
        <View
          style={
            styles.calendarHeader
          }
        >
          <Pressable
            style={
              styles.calendarArrow
            }
            onPress={() =>
              mudarMesCalendario(-1)
            }
          >
            <Text
              style={
                styles.calendarArrowText
              }
            >
              ‹
            </Text>
          </Pressable>

          <View
            style={
              styles.calendarTitleContainer
            }
          >
            <Text
              style={
                styles.calendarTitle
              }
            >
              {obterNomeMes(
                mesCalendario
              )}
            </Text>

            <Pressable
              style={
                styles.todayButton
              }
              onPress={
                irParaHoje
              }
            >
              <Text
                style={
                  styles.todayButtonText
                }
              >
                Hoje
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={
              styles.calendarArrow
            }
            onPress={() =>
              mudarMesCalendario(1)
            }
          >
            <Text
              style={
                styles.calendarArrowText
              }
            >
              ›
            </Text>
          </Pressable>
        </View>

        <View
          style={
            styles.weekHeader
          }
        >
          {diasSemana.map(
            (
              diaSemana,
              index
            ) => (
              <Text
                key={`${diaSemana}-${index}`}
                style={
                  styles.weekDayText
                }
              >
                {diaSemana}
              </Text>
            )
          )}
        </View>

        <View
          style={
            styles.calendarGrid
          }
        >
          {dias.map(
            (data, index) => {
              if (!data) {
                return (
                  <View
                    key={`vazio-${index}`}
                    style={
                      styles.calendarDay
                    }
                  />
                );
              }

              const selecionado =
                data ===
                dataSelecionada;

              const hoje =
                data ===
                obterDataHoje();

              const temAula =
                aulas.some(
                  (aula) =>
                    aula.data ===
                    data
                );

              return (
                <Pressable
                  key={data}
                  style={[
                    styles.calendarDay,
                    selecionado &&
                      styles.calendarDaySelected,
                  ]}
                  onPress={() =>
                    selecionarData(
                      data
                    )
                  }
                >
                  <Text
                    style={[
                      styles.calendarDayText,
                      selecionado &&
                        styles.calendarDayTextSelected,
                      hoje &&
                        !selecionado &&
                        styles.calendarTodayText,
                    ]}
                  >
                    {Number(
                      data.slice(-2)
                    )}
                  </Text>

                  {temAula && (
                    <View
                      style={[
                        styles.calendarDot,
                        selecionado &&
                          styles.calendarDotSelected,
                      ]}
                    />
                  )}
                </Pressable>
              );
            }
          )}
        </View>

        <View
          style={
            styles.selectedDateCalendar
          }
        >
          <Text
            style={
              styles.selectedDateText
            }
          >
            {formatarData(
              dataSelecionada
            )}{' '}
            -{' '}
            {obterDiaDaSemana(
              dataSelecionada
            )}
          </Text>
        </View>
      </View>
    );
  }

  async function salvarAula() {
    const dataBanco =
      converterDataParaBanco(
        dataAula
      );

    if (
      !dataBanco ||
      !horario.trim() ||
      !quantidadeAlunos.trim()
    ) {
      Alert.alert(
        'Atenção',
        'Informe uma data válida no formato DD/MM/AAAA, o horário e a quantidade de alunos.'
      );
      return;
    }

    const quantidade =
      Number(
        quantidadeAlunos
      );

    if (
      !Number.isInteger(
        quantidade
      ) ||
      quantidade <= 0
    ) {
      Alert.alert(
        'Atenção',
        'A quantidade de alunos deve ser um número inteiro maior que zero.'
      );
      return;
    }

    const existeMesmoHorario =
      aulas.some(
        (aula) =>
          aula.id !==
            aulaEditando &&
          aula.data ===
            dataBanco &&
          aula.horario ===
            horario.trim()
      );

    if (existeMesmoHorario) {
      Alert.alert(
        'Aula já cadastrada',
        'Já existe uma aula nessa data e nesse horário.'
      );
      return;
    }

    try {
      if (
        aulaEditando !==
        null
      ) {
        await editarAula(
          aulaEditando,
          dataBanco,
          horario.trim(),
          quantidade
        );

        Alert.alert(
          'Aula atualizada',
          'A aula foi atualizada com sucesso.'
        );
      } else {
        await criarAula(
          dataBanco,
          horario.trim(),
          quantidade
        );

        Alert.alert(
          'Aula criada',
          'A nova aula foi criada com sucesso.'
        );
      }

      limparFormularioAula();

      const aulasAtualizadas =
        await buscarAulas();

      setAulas(
        aulasAtualizadas
      );

      await carregarAlunosDeTodasAsAulas(
        aulasAtualizadas
      );
    } catch (erro: any) {
      if (
        erro?.message ===
        'VAGAS_MENOR_RESERVAS'
      ) {
        Alert.alert(
          'Não foi possível alterar',
          'A quantidade de alunos não pode ser menor que o número de alunos já reservados.'
        );
      } else {
        Alert.alert(
          'Erro',
          'Não foi possível salvar a aula.'
        );
      }
    }
  }

  function iniciarEdicao(
    aula: Aula
  ) {
    setAulaEditando(
      aula.id
    );

    if (aula.data) {
      setDataSelecionada(
        aula.data
      );

      const [
        ano,
        mes,
      ] =
        aula.data
          .split('-')
          .map(Number);

      setMesCalendario(
        new Date(
          ano,
          mes - 1,
          1
        )
      );
    }

    setDataAula(
      aula.data
        ? formatarData(
            aula.data
          )
        : ''
    );

    setHorario(
      aula.horario
    );

    setQuantidadeAlunos(
      String(
        aula.capacidade
      )
    );
  }

  async function removerAlunoDaAulaAdmin(
    alunoId: number,
    aulaId: number,
    nomeAluno: string
  ) {
    Alert.alert(
      'Remover aluno',
      `Deseja remover ${nomeAluno} desta aula?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Remover',
          style: 'destructive',
          onPress:
            async () => {
              try {
                await removerAlunoDaAula(
                  alunoId,
                  aulaId
                );

                const aulasAtualizadas =
                  await buscarAulas();

                setAulas(
                  aulasAtualizadas
                );

                await carregarAlunosDeTodasAsAulas(
                  aulasAtualizadas
                );

                Alert.alert(
                  'Aluno removido',
                  `${nomeAluno} foi removido da aula.`
                );
              } catch (erro) {
                Alert.alert(
                  'Erro',
                  'Não foi possível remover o aluno da aula.'
                );
              }
            },
        },
      ]
    );
  }

  async function removerAula(
    aulaId: number
  ) {
    try {
      await excluirAula(
        aulaId
      );

      const aulasAtualizadas =
        await buscarAulas();

      setAulas(
        aulasAtualizadas
      );

      await carregarAlunosDeTodasAsAulas(
        aulasAtualizadas
      );

      Alert.alert(
        'Aula excluída',
        'A aula foi excluída com sucesso.'
      );
    } catch (erro: any) {
      if (
        erro?.message ===
        'AULA_COM_RESERVAS'
      ) {
        Alert.alert(
          'Não foi possível excluir',
          'Remova os alunos inscritos nessa aula primeiro. Depois disso, será possível excluir a aula.'
        );
      } else {
        Alert.alert(
          'Erro',
          'Não foi possível excluir a aula.'
        );
      }
    }
  }

  function confirmarExclusao(
    aulaId: number
  ) {
    Alert.alert(
      'Excluir aula',
      'Tem certeza que deseja excluir essa aula?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () =>
            removerAula(
              aulaId
            ),
        },
      ]
    );
  }

  function sair() {
    voltarParaLogin();
  }

  // ==============================
  // TELA DE RECUPERAÇÃO
  // ==============================

  if (tela === 'recuperar') {
    return (
      <SafeAreaView
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={
            styles.centerContent
          }
        >
          <View
            style={
              styles.logoContainer
            }
          >
            <Image
              source={require('../../assets/logo-ello.png')}
              style={
                styles.logoImage
              }
            />
          </View>

          <View
            style={styles.card}
          >
            <Pressable
              style={
                styles.backButton
              }
              onPress={
                voltarParaTelaAnterior
              }
            >
              <Text
                style={
                  styles.backButtonText
                }
              >
                ← Voltar
              </Text>
            </Pressable>

            <Text
              style={styles.title}
            >
              Esqueci minha senha
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Usuário"
              placeholderTextColor="#999"
              value={
                usuarioRecuperacao
              }
              onChangeText={
                setUsuarioRecuperacao
              }
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Nova senha"
              placeholderTextColor="#999"
              value={novaSenha}
              onChangeText={
                setNovaSenha
              }
              secureTextEntry={
                !mostrarSenha
              }
            />

            <TextInput
              style={styles.input}
              placeholder="Confirmar nova senha"
              placeholderTextColor="#999"
              value={
                confirmarNovaSenha
              }
              onChangeText={
                setConfirmarNovaSenha
              }
              secureTextEntry={
                !mostrarSenha
              }
            />

            <Pressable
              style={
                styles.showPasswordButton
              }
              onPress={() =>
                setMostrarSenha(
                  !mostrarSenha
                )
              }
            >
              <Text
                style={
                  styles.showPasswordText
                }
              >
                {mostrarSenha
                  ? 'Ocultar senha'
                  : 'Mostrar senha'}
              </Text>
            </Pressable>

            <Pressable
              style={
                styles.primaryButton
              }
              onPress={
                recuperarSenha
              }
            >
              <Text
                style={
                  styles.primaryButtonText
                }
              >
                Alterar senha
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ==============================
  // TELA DE LOGIN
  // ==============================

  if (tela === 'login') {
    return (
      <SafeAreaView
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={
            styles.centerContent
          }
        >
          <View
            style={
              styles.logoContainer
            }
          >
            <Image
              source={require('../../assets/logo-ello.png')}
              style={
                styles.logoImage
              }
            />
          </View>

          <View
            style={styles.card}
          >
            <Text
              style={styles.title}
            >
              Entrar
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Usuário"
              placeholderTextColor="#999"
              value={usuario}
              onChangeText={setUsuario}
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Senha"
              placeholderTextColor="#999"
              value={senha}
              onChangeText={setSenha}
              secureTextEntry={
                !mostrarSenha
              }
            />

            <Pressable
              style={
                styles.showPasswordButton
              }
              onPress={() =>
                setMostrarSenha(
                  !mostrarSenha
                )
              }
            >
              <Text
                style={
                  styles.showPasswordText
                }
              >
                {mostrarSenha
                  ? 'Ocultar senha'
                  : 'Mostrar senha'}
              </Text>
            </Pressable>

            <Pressable
              style={
                styles.primaryButton
              }
              onPress={
                fazerLogin
              }
            >
              <Text
                style={
                  styles.primaryButtonText
                }
              >
                Entrar
              </Text>
            </Pressable>

            {/* CRIAR CONTA PRIMEIRO */}
            <Pressable
              style={
                styles.secondaryButton
              }
              onPress={() => {
                setUsuario('');
                setSenha('');
                setMostrarSenha(false);
                setConfirmarSenha('');
                setTela('cadastro');
              }}
            >
              <Text
                style={
                  styles.secondaryButtonText
                }
              >
                Criar conta
              </Text>
            </Pressable>

            {/* ESQUECI A SENHA ABAIXO DE CRIAR CONTA */}
            <Pressable
              style={
                styles.forgotButton
              }
              onPress={() => {
                setUsuarioRecuperacao('');
                setNovaSenha('');
                setConfirmarNovaSenha('');
                setMostrarSenha(false);
                setTela('recuperar');
              }}
            >
              <Text
                style={
                  styles.forgotButtonText
                }
              >
                Esqueci minha senha
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ==============================
  // TELA DE CADASTRO
  // ==============================

  if (tela === 'cadastro') {
    return (
      <SafeAreaView
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={
            styles.pageContent
          }
        >
          <Pressable
            style={
              styles.backButton
            }
            onPress={
              voltarParaTelaAnterior
            }
          >
            <Text
              style={
                styles.backButtonText
              }
            >
              ← Voltar
            </Text>
          </Pressable>

          <View
            style={
              styles.logoContainer
            }
          >
            <Image
              source={require('../../assets/logo-ello.png')}
              style={
                styles.logoImage
              }
            />
          </View>

          <View
            style={styles.card}
          >
            <Text
              style={styles.title}
            >
              Cadastro
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Usuário"
              placeholderTextColor="#999"
              value={usuario}
              onChangeText={setUsuario}
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Senha"
              placeholderTextColor="#999"
              value={senha}
              onChangeText={setSenha}
              secureTextEntry={
                !mostrarSenha
              }
            />

            <TextInput
              style={styles.input}
              placeholder="Confirmar senha"
              placeholderTextColor="#999"
              value={confirmarSenha}
              onChangeText={
                setConfirmarSenha
              }
              secureTextEntry={
                !mostrarSenha
              }
            />

            <Pressable
              style={
                styles.showPasswordButton
              }
              onPress={() =>
                setMostrarSenha(
                  !mostrarSenha
                )
              }
            >
              <Text
                style={
                  styles.showPasswordText
                }
              >
                {mostrarSenha
                  ? 'Ocultar senha'
                  : 'Mostrar senha'}
              </Text>
            </Pressable>

            <Pressable
              style={
                styles.primaryButton
              }
              onPress={
                fazerCadastro
              }
            >
              <Text
                style={
                  styles.primaryButtonText
                }
              >
                Cadastrar
              </Text>
            </Pressable>

            <Pressable
              style={
                styles.secondaryButton
              }
              onPress={
                voltarParaTelaAnterior
              }
            >
              <Text
                style={
                  styles.secondaryButtonText
                }
              >
                Voltar para login
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ==============================
  // TELA DO ALUNO
  // ==============================

  if (tela === 'aluno') {
    const idsReservados =
      new Set(
        minhasAulas.map(
          (aula) => aula.id
        )
      );

    const aulasDaData =
      aulas.filter(
        (aula) =>
          aula.data ===
          dataSelecionada
      );

    return (
      <SafeAreaView
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={
            styles.pageContent
          }
        >
          <Pressable
            style={
              styles.backButton
            }
            onPress={
              voltarParaLogin
            }
          >
            <Text
              style={
                styles.backButtonText
              }
            >
              ← Voltar
            </Text>
          </Pressable>

          <View
            style={styles.header}
          >
            <View>
              <Text
                style={styles.logo}
              >
                Ello BT
              </Text>

              <Text
                style={styles.welcome}
              >
                Olá,{' '}
                {usuarioAtual?.usuario}
              </Text>
            </View>

            <Pressable
              style={
                styles.logoutButton
              }
              onPress={sair}
            >
              <Text
                style={
                  styles.logoutText
                }
              >
                Sair
              </Text>
            </Pressable>
          </View>

          <Text
            style={
              styles.sectionTitle
            }
          >
            Agenda de aulas
          </Text>

          <Text
            style={
              styles.sectionSubtitle
            }
          >
            Escolha uma data no
            calendário para ver as
            aulas disponíveis.
          </Text>

          {renderCalendario()}

          <Text
            style={
              styles.selectedScheduleTitle
            }
          >
            Aulas de{' '}
            {formatarData(
              dataSelecionada
            )}
          </Text>

          {aulasDaData.length ===
          0 ? (
            <View
              style={
                styles.emptyCard
              }
            >
              <Text
                style={
                  styles.emptyText
                }
              >
                Não há aulas
                cadastradas para
                esta data.
              </Text>
            </View>
          ) : (
            aulasDaData.map(
              (aula) => {
                const reservada =
                  idsReservados.has(
                    aula.id
                  );

                return (
                  <View
                    key={aula.id}
                    style={
                      styles.classCard
                    }
                  >
                    <View
                      style={
                        styles.classHeaderRow
                      }
                    >
                      <View>
                        <Text
                          style={
                            styles.classDay
                          }
                        >
                          {aula.dia}
                        </Text>

                        <Text
                          style={
                            styles.classTime
                          }
                        >
                          {aula.horario}
                        </Text>
                      </View>

                      <View
                        style={
                          styles.dateBadge
                        }
                      >
                        <Text
                          style={
                            styles.dateBadgeText
                          }
                        >
                          {formatarData(
                            aula.data
                          )}
                        </Text>
                      </View>
                    </View>

                    {renderMedidorVagas(
                      aula
                    )}

                    {reservada ? (
                      <Pressable
                        style={
                          styles.cancelButton
                        }
                        onPress={() =>
                          confirmarCancelamentoReserva(
                            aula.id
                          )
                        }
                      >
                        <Text
                          style={
                            styles.cancelButtonText
                          }
                        >
                          Cancelar
                          reserva
                        </Text>
                      </Pressable>
                    ) : (
                      <Pressable
                        style={[
                          styles.primaryButton,
                          aula.vagas <=
                            0 &&
                            styles.disabledButton,
                        ]}
                        disabled={
                          aula.vagas <=
                          0
                        }
                        onPress={() =>
                          fazerReserva(
                            aula.id
                          )
                        }
                      >
                        <Text
                          style={
                            styles.primaryButtonText
                          }
                        >
                          {aula.vagas >
                          0
                            ? 'Reservar aula'
                            : 'Sem vagas'}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                );
              }
            )
          )}

          <Text
            style={
              styles.sectionTitle
            }
          >
            Minhas reservas
          </Text>

          {minhasAulas.length ===
          0 ? (
            <View
              style={
                styles.emptyCard
              }
            >
              <Text
                style={
                  styles.emptyText
                }
              >
                Você ainda não possui
                reservas.
              </Text>
            </View>
          ) : (
            minhasAulas.map(
              (aula) => (
                <View
                  key={aula.id}
                  style={
                    styles.myReservation
                  }
                >
                  <View>
                    <Text
                      style={
                        styles.classDay
                      }
                    >
                      {aula.data
                        ? `${formatarData(
                            aula.data
                          )} - ${
                            aula.dia
                          }`
                        : aula.dia}
                    </Text>

                    <Text
                      style={
                        styles.classTime
                      }
                    >
                      {aula.horario}
                    </Text>
                  </View>

                  <View
                    style={
                      styles.myReservationActions
                    }
                  >
                    <Text
                      style={
                        styles.reservedText
                      }
                    >
                      Reservada
                    </Text>

                    <Pressable
                      style={
                        styles.smallCancelButton
                      }
                      onPress={() =>
                        confirmarCancelamentoReserva(
                          aula.id
                        )
                      }
                    >
                      <Text
                        style={
                          styles.smallCancelButtonText
                        }
                      >
                        Cancelar
                      </Text>
                    </Pressable>
                  </View>
                </View>
              )
            )
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ==============================
  // TELA DO ADMIN
  // ==============================

  return (
    <SafeAreaView
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={
          styles.pageContent
        }
      >
        <Pressable
          style={
            styles.backButton
          }
          onPress={
            voltarParaLogin
          }
        >
          <Text
            style={
              styles.backButtonText
            }
          >
            ← Voltar
          </Text>
        </Pressable>

        <View
          style={styles.header}
        >
          <View>
            <Text
              style={styles.logo}
            >
              Ello BT
            </Text>

            <Text
              style={styles.welcome}
            >
              Painel administrativo
            </Text>
          </View>

          <Pressable
            style={
              styles.logoutButton
            }
            onPress={sair}
          >
            <Text
              style={
                styles.logoutText
              }
            >
              Sair
            </Text>
          </Pressable>
        </View>

        <View
          style={styles.card}
        >
          <Text
            style={styles.title}
          >
            {aulaEditando !==
            null
              ? 'Editar aula'
              : 'Nova aula'}
          </Text>

          <Text
            style={styles.fieldLabel}
          >
            Escolha a data da aula
          </Text>

          {renderCalendario()}

          <View
            style={
              styles.selectedDateCard
            }
          >
            <Text
              style={
                styles.selectedDateLabel
              }
            >
              Data selecionada
            </Text>

            <Text
              style={
                styles.selectedDateValue
              }
            >
              {formatarData(
                dataSelecionada
              )}
            </Text>

            <Text
              style={
                styles.selectedDateWeekday
              }
            >
              {obterDiaDaSemana(
                dataSelecionada
              )}
            </Text>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Horário (ex.: 18:00)"
            placeholderTextColor="#999"
            value={horario}
            onChangeText={setHorario}
          />

          <TextInput
            style={styles.input}
            placeholder="Quantidade máxima de alunos"
            placeholderTextColor="#999"
            value={
              quantidadeAlunos
            }
            onChangeText={
              setQuantidadeAlunos
            }
            keyboardType="numeric"
          />

          <Pressable
            style={
              styles.primaryButton
            }
            onPress={
              salvarAula
            }
          >
            <Text
              style={
                styles.primaryButtonText
              }
            >
              {aulaEditando !==
              null
                ? 'Salvar alterações'
                : 'Criar aula'}
            </Text>
          </Pressable>

          {aulaEditando !==
            null && (
            <Pressable
              style={
                styles.secondaryButton
              }
              onPress={
                limparFormularioAula
              }
            >
              <Text
                style={
                  styles.secondaryButtonText
                }
              >
                Cancelar edição
              </Text>
            </Pressable>
          )}
        </View>

        <Text
          style={
            styles.sectionTitle
          }
        >
          Aulas cadastradas
        </Text>

        {aulas.length ===
        0 ? (
          <View
            style={
              styles.emptyCard
            }
          >
            <Text
              style={
                styles.emptyText
              }
            >
              Nenhuma aula
              cadastrada.
            </Text>
          </View>
        ) : (
          aulas.map((aula) => {
            const alunos =
              alunosPorAula[
                aula.id
              ] ?? [];

            return (
              <View
                key={aula.id}
                style={
                  styles.classCard
                }
              >
                <Text
                  style={
                    styles.classDay
                  }
                >
                  {aula.data
                    ? `${formatarData(
                        aula.data
                      )} - ${
                        aula.dia
                      }`
                    : aula.dia}
                </Text>

                <Text
                  style={
                    styles.classTime
                  }
                >
                  {aula.horario}
                </Text>

                {renderMedidorVagas(
                  aula
                )}

                <View
                  style={
                    styles.studentsContainer
                  }
                >
                  <Text
                    style={
                      styles.studentsTitle
                    }
                  >
                    Alunos inscritos
                  </Text>

                  {alunos.length ===
                  0 ? (
                    <Text
                      style={
                        styles.noStudentsText
                      }
                    >
                      Nenhum aluno
                      reservado
                    </Text>
                  ) : (
                    alunos.map(
                      (
                        aluno,
                        index
                      ) => (
                        <View
                          key={
                            aluno.id
                          }
                          style={
                            styles.studentRow
                          }
                        >
                          <View
                            style={
                              styles.studentInfo
                            }
                          >
                            <Text
                              style={
                                styles.studentNumber
                              }
                            >
                              {index +
                                1}
                              .
                            </Text>

                            <Text
                              style={
                                styles.studentName
                              }
                            >
                              {
                                aluno.usuario
                              }
                            </Text>
                          </View>

                          <Pressable
                            style={
                              styles.removeStudentButton
                            }
                            onPress={() =>
                              removerAlunoDaAulaAdmin(
                                aluno.id,
                                aula.id,
                                aluno.usuario
                              )
                            }
                          >
                            <Text
                              style={
                                styles.removeStudentText
                              }
                            >
                              Remover
                            </Text>
                          </Pressable>
                        </View>
                      )
                    )
                  )}
                </View>

                <View
                  style={
                    styles.adminButtons
                  }
                >
                  <Pressable
                    style={
                      styles.editButton
                    }
                    onPress={() =>
                      iniciarEdicao(
                        aula
                      )
                    }
                  >
                    <Text
                      style={
                        styles.editText
                      }
                    >
                      Editar
                    </Text>
                  </Pressable>

                  <Pressable
                    style={
                      styles.deleteButton
                    }
                    onPress={() =>
                      confirmarExclusao(
                        aula.id
                      )
                    }
                  >
                    <Text
                      style={
                        styles.deleteText
                      }
                    >
                      Excluir
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ==============================
// ESTILOS
// ==============================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F5FF',
  },

  centerContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },

  pageContent: {
    padding: 20,
    paddingBottom: 40,
  },

  // ==============================
  // VOLTAR
  // ==============================

  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 15,
  },

  backButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7C5CFC',
  },

  // ==============================
  // LOGO
  // ==============================

  logoContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },

  logoImage: {
    width: 170,
    height: 170,
    borderRadius: 85,
    resizeMode: 'cover',
  },

  logo: {
    fontSize: 32,
    fontWeight: '800',
    color: '#7C5CFC',
  },

  // ==============================
  // CARD
  // ==============================

  card: {
    width: '100%',
    maxWidth: 500,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#222',
    marginBottom: 20,
  },

  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
  },

  // ==============================
  // SENHA
  // ==============================

  showPasswordButton: {
    alignSelf: 'flex-end',
    marginTop: -4,
    marginBottom: 6,
    paddingVertical: 4,
  },

  showPasswordText: {
    color: '#7C5CFC',
    fontSize: 14,
    fontWeight: '600',
  },

  forgotButton: {
    alignItems: 'center',
    marginTop: 14,
  },

  forgotButtonText: {
    color: '#7C5CFC',
    fontSize: 14,
    fontWeight: '600',
  },

  // ==============================
  // INPUTS
  // ==============================

  input: {
    width: '100%',
    height: 50,
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 12,
    backgroundColor: '#FAFAFA',
    color: '#222',
  },

  // ==============================
  // VAGAS
  // ==============================

  capacityContainer: {
    marginTop: 8,
    marginBottom: 8,
  },

  capacityText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#444',
    marginBottom: 3,
  },

  studentsText: {
    fontSize: 15,
    color: '#7C5CFC',
    fontWeight: '600',
    marginTop: 2,
    marginBottom: 12,
  },

  // ==============================
  // BOTÕES
  // ==============================

  primaryButton: {
    width: '100%',
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#7C5CFC',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    marginTop: 5,
  },

  primaryButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },

  secondaryButton: {
    width: '100%',
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#7C5CFC',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 15,
    marginTop: 10,
  },

  secondaryButtonText: {
    color: '#7C5CFC',
    fontSize: 16,
    fontWeight: '700',
  },

  disabledButton: {
    opacity: 0.5,
  },

  // ==============================
  // HEADER
  // ==============================

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },

  welcome: {
    fontSize: 15,
    color: '#777',
    marginTop: 3,
  },

  logoutButton: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#EDE9FE',
  },

  logoutText: {
    color: '#7C5CFC',
    fontWeight: '700',
  },

  // ==============================
  // SEÇÕES
  // ==============================

  sectionTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: '#222',
    marginTop: 10,
    marginBottom: 12,
  },

  sectionSubtitle: {
    fontSize: 14,
    color: '#777',
    marginTop: -5,
    marginBottom: 14,
    lineHeight: 20,
  },

  selectedScheduleTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    marginTop: 4,
    marginBottom: 12,
  },

  // ==============================
  // CALENDÁRIO
  // ==============================

  calendarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#ECE8FF',
  },

  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  calendarTitleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  calendarTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2B2440',
    textTransform: 'capitalize',
  },

  calendarArrow: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F0ECFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  calendarArrowText: {
    fontSize: 28,
    lineHeight: 30,
    color: '#7C5CFC',
    fontWeight: '700',
  },

  todayButton: {
    marginTop: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#EDE9FE',
  },

  todayButtonText: {
    color: '#7C5CFC',
    fontSize: 12,
    fontWeight: '700',
  },

  weekHeader: {
    flexDirection: 'row',
    marginBottom: 6,
  },

  weekDayText: {
    flex: 1,
    textAlign: 'center',
    color: '#888',
    fontSize: 12,
    fontWeight: '700',
  },

  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  calendarDay: {
    width: '14.2857%',
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    position: 'relative',
  },

  calendarDaySelected: {
    backgroundColor: '#7C5CFC',
  },

  calendarDayText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },

  calendarDayTextSelected: {
    color: '#FFF',
    fontWeight: '800',
  },

  calendarTodayText: {
    color: '#7C5CFC',
    fontWeight: '800',
  },

  calendarDot: {
    position: 'absolute',
    bottom: 5,
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#7C5CFC',
  },

  calendarDotSelected: {
    backgroundColor: '#FFF',
  },

  selectedDateCalendar: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F0EEF7',
    alignItems: 'center',
  },

  selectedDateText: {
    fontSize: 13,
    color: '#555',
    fontWeight: '600',
  },

  selectedDateCard: {
    backgroundColor: '#F7F5FF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E7E0FF',
  },

  selectedDateLabel: {
    fontSize: 12,
    color: '#888',
    fontWeight: '600',
    textTransform: 'uppercase',
  },

  selectedDateValue: {
    fontSize: 22,
    color: '#7C5CFC',
    fontWeight: '800',
    marginTop: 3,
  },

  selectedDateWeekday: {
    fontSize: 14,
    color: '#555',
    marginTop: 2,
  },

  // ==============================
  // AULAS
  // ==============================

  classHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 2,
  },

  dateBadge: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 10,
  },

  dateBadgeText: {
    color: '#6D4FF2',
    fontSize: 11,
    fontWeight: '700',
  },

  classCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },

  classDay: {
    fontSize: 18,
    fontWeight: '700',
    color: '#222',
  },

  classTime: {
    fontSize: 16,
    color: '#666',
    marginTop: 4,
  },

  // ==============================
  // ALUNOS
  // ==============================

  studentsContainer: {
    backgroundColor: '#F7F5FF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },

  studentsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 10,
  },

  noStudentsText: {
    fontSize: 14,
    color: '#888',
    fontStyle: 'italic',
  },

  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
  },

  studentInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },

  studentNumber: {
    width: 25,
    fontSize: 14,
    color: '#777',
    fontWeight: '600',
  },

  studentName: {
    fontSize: 15,
    color: '#333',
    fontWeight: '500',
  },

  removeStudentButton: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
    marginLeft: 10,
  },

  removeStudentText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },

  // ==============================
  // CANCELAR
  // ==============================

  cancelButton: {
    width: '100%',
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cancelButtonText: {
    color: '#DC2626',
    fontWeight: '700',
    fontSize: 15,
  },

  // ==============================
  // VAZIO
  // ==============================

  emptyCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
  },

  emptyText: {
    color: '#777',
    fontSize: 15,
  },

  // ==============================
  // MINHAS RESERVAS
  // ==============================

  myReservation: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  myReservationActions: {
    alignItems: 'flex-end',
    marginLeft: 12,
  },

  reservedText: {
    color: '#16A34A',
    fontWeight: '700',
    marginBottom: 8,
  },

  smallCancelButton: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
  },

  smallCancelButtonText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '700',
  },

  // ==============================
  // ADMIN
  // ==============================

  adminButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 5,
  },

  editButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#EDE9FE',
    alignItems: 'center',
    justifyContent: 'center',
  },

  editText: {
    color: '#7C5CFC',
    fontWeight: '700',
  },

  deleteButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },

  deleteText: {
    color: '#DC2626',
    fontWeight: '700',
  },
});