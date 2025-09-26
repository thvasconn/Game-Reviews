import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Gamepad2, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import { toast } from 'sonner';

interface Person {
  id: string;
  name: string;
}

interface Game {
  id: string;
  name: string;
}

interface Review {
  id: string;
  game_id: string;
  person_id: string;
  played: boolean;
  rating: number;
}

const GameScorecard = () => {
  const [people, setPeople] = useState<Person[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [needsToCreateProfile, setNeedsToCreateProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateProfile = async () => {
    if (!newProfileName.trim() || !currentUser) {
      toast.error('Por favor, digite um nome para o perfil.');
      return;
    }

    try {
      const { error } = await supabase.from('people').insert({
        id: currentUser.id,
        name: newProfileName.trim(),
      });

      if (error) throw error;

      toast.success('Perfil criado com sucesso! Bem-vindo(a)!');
      await loadData();

    } catch (error) {
      toast.error('Erro ao criar o perfil. Tente novamente.');
      console.error('Erro detalhado:', error);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      setNeedsToCreateProfile(false);

      const { data: { session } } = await supabase.auth.getSession();
      setCurrentUser(session?.user ?? null);

      if (session) {
        const { data: profile } = await supabase
          .from('people')
          .select('id')
          .eq('id', session.user.id)
          .single();

        if (!profile) {
          setNeedsToCreateProfile(true);
          setLoading(false);
          return;
        }
      }

      const { data: peopleData, error: peopleError } = await supabase
        .from('people')
        .select('*')
        .order('created_at');
      if (peopleError) throw peopleError;

      const { data: gamesData, error: gamesError } = await supabase
        .from('games')
        .select('*')
        .order('created_at');
      if (gamesError) throw gamesError;

      const { data: reviewsData, error: reviewsError } = await supabase
        .from('reviews')
        .select('*');
      if (reviewsError) throw reviewsError;

      setPeople(peopleData || []);
      setGames(gamesData || []);
      setReviews(reviewsData || []);

    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const createInitialData = async () => {
    try {
      const initialPeople = ['Th', 'Jay', 'Milessis'];
      const { data: peopleData, error: peopleError } = await supabase
        .from('people')
        .insert(initialPeople.map(name => ({ name })))
        .select();

      if (peopleError) throw peopleError;

      const initialGames = [
        'Clair Obscur: Expedition 33',
        'Hollow Knight: Silk Song',
        'Kingdom Come: Deliverance 2'
      ];

      const { data: gamesData, error: gamesError } = await supabase
        .from('games')
        .insert(initialGames.map(name => ({ name })))
        .select();

      if (gamesError) throw gamesError;

      const initialReviews = [];
      for (const game of gamesData) {
        for (const person of peopleData) {
          initialReviews.push({
            game_id: game.id,
            person_id: person.id,
            played: false,
            rating: 0
          });
        }
      }

      const { data: reviewsData, error: reviewsError } = await supabase
        .from('reviews')
        .insert(initialReviews)
        .select();

      if (reviewsError) throw reviewsError;

      setPeople(peopleData);
      setGames(gamesData);
      setReviews(reviewsData);

    } catch (error) {
      console.error('Error creating initial data:', error);
      toast.error('Erro ao criar dados iniciais');
    }
  };

  const addNewGame = async () => {
    try {
      const { data: gameData, error: gameError } = await supabase
        .from('games')
        .insert({ name: '' })
        .select()
        .single();

      if (gameError) throw gameError;

      const newReviews = people.map(person => ({
        game_id: gameData.id,
        person_id: person.id,
        played: false,
        rating: 0
      }));

      const { data: reviewsData, error: reviewsError } = await supabase
        .from('reviews')
        .insert(newReviews)
        .select();

      if (reviewsError) throw reviewsError;

      setGames([...games, gameData]);
      setReviews([...reviews, ...reviewsData]);
      toast.success('Jogo adicionado com sucesso');
    } catch (error) {
      console.error('Error adding game:', error);
      toast.error('Erro ao adicionar jogo');
    }
  };

  const addNewPerson = async () => {
    const personName = prompt('Digite o nome da nova pessoa:');
    if (personName && personName.trim()) {
      try {
        const { data: personData, error: personError } = await supabase
          .from('people')
          .insert({ name: personName.trim() })
          .select()
          .single();

        if (personError) throw personError;

        const newReviews = games.map(game => ({
          game_id: game.id,
          person_id: personData.id,
          played: false,
          rating: 0
        }));

        const { data: reviewsData, error: reviewsError } = await supabase
          .from('reviews')
          .insert(newReviews)
          .select();

        if (reviewsError) throw reviewsError;

        setPeople([...people, personData]);
        setReviews([...reviews, ...reviewsData]);
        toast.success('Pessoa adicionada com sucesso');
      } catch (error) {
        console.error('Error adding person:', error);
        toast.error('Erro ao adicionar pessoa');
      }
    }
  };

  const deletePerson = async (personId: string) => {
    if (confirm('Tem certeza que deseja deletar esta pessoa? Todas as avaliações serão removidas.')) {
      try {
        const { error: reviewsError } = await supabase
          .from('reviews')
          .delete()
          .eq('person_id', personId);

        if (reviewsError) throw reviewsError;

        const { error: personError } = await supabase
          .from('people')
          .delete()
          .eq('id', personId);

        if (personError) throw personError;

        setPeople(people.filter(p => p.id !== personId));
        setReviews(reviews.filter(r => r.person_id !== personId));
        toast.success('Pessoa deletada com sucesso');
      } catch (error) {
        console.error('Error deleting person:', error);
        toast.error('Erro ao deletar pessoa');
      }
    }
  };

  const deleteGame = async (gameId: string) => {
    if (confirm('Tem certeza que deseja deletar este jogo? Todas as avaliações serão removidas.')) {
      try {
        const { error: reviewsError } = await supabase
          .from('reviews')
          .delete()
          .eq('game_id', gameId);

        if (reviewsError) throw reviewsError;

        const { error: gameError } = await supabase
          .from('games')
          .delete()
          .eq('id', gameId);

        if (gameError) throw gameError;

        setGames(games.filter(g => g.id !== gameId));
        setReviews(reviews.filter(r => r.game_id !== gameId));
        toast.success('Jogo deletado com sucesso');
      } catch (error) {
        console.error('Error deleting game:', error);
        toast.error('Erro ao deletar jogo');
      }
    }
  };

  const updateGameName = async (gameId: string, name: string) => {
    try {
      const { error } = await supabase
        .from('games')
        .update({ name })
        .eq('id', gameId);

      if (error) throw error;

      setGames(games.map(game =>
        game.id === gameId ? { ...game, name } : game
      ));
    } catch (error) {
      console.error('Error updating game name:', error);
      toast.error('Erro ao atualizar nome do jogo');
    }
  };

  const updateReview = async (gameId: string, personId: string, field: 'played' | 'rating', value: boolean | string) => {
    try {
      const existingReview = reviews.find(r => r.game_id === gameId && r.person_id === personId);

      if (existingReview) {
        let updateData: any = {};

        if (field === 'rating') {
          updateData[field] = parseInt(value as string) || 0;
        } else {
          updateData[field] = value;
        }

        const { error } = await supabase
          .from('reviews')
          .update(updateData)
          .eq('id', existingReview.id);

        if (error) throw error;

        setReviews(reviews.map(review =>
          review.id === existingReview.id
            ? { ...review, ...updateData }
            : review
        ));
      } else {
        const newReviewData = {
          game_id: gameId,
          person_id: personId,
          played: field === 'played' ? (value as boolean) : false,
          rating: field === 'rating' ? (parseInt(value as string) || 0) : 0
        };

        const { data: newReview, error } = await supabase
          .from('reviews')
          .insert(newReviewData)
          .select()
          .single();

        if (error) throw error;
        setReviews([...reviews, newReview]);
      }
    } catch (error) {
      console.error('Error updating review:', error);
      toast.error('Erro ao atualizar avaliação');
    }
  };

  const getReview = (gameId: string, personId: string) => {
    return reviews.find(r => r.game_id === gameId && r.person_id === personId) ||
      { played: false, rating: 0 };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="text-center">
          <Gamepad2 className="h-12 w-12 mx-auto mb-4 animate-pulse text-primary" />
          <p className="text-muted-foreground">Carregando dados...</p>
        </div>
      </div>
    );
  }

  if (needsToCreateProfile) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <Card className="w-full max-w-md animate-in fade-in-50">
          <CardHeader>
            <CardTitle className="text-2xl text-center">Crie seu Perfil de Jogador</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              É sua primeira vez aqui! Escolha um nome de jogador para aparecer na tabela.
            </p>

            <Input
              placeholder="Seu nome de jogador..."
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleCreateProfile()}
            />

            <Button onClick={handleCreateProfile} className="w-full">
              Salvar e Continuar
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <Card className="border-border bg-card">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center gap-3 text-3xl font-bold text-foreground">
              <Gamepad2 className="h-8 w-8 text-primary" />
              Game Review da Galera
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="flex gap-4 justify-center flex-wrap">
              <Button
                onClick={addNewGame}
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Novo Jogo
              </Button>
              <Button
                onClick={addNewPerson}
                variant="secondary"
                className="bg-secondary hover:bg-secondary/90 text-secondary-foreground font-semibold"
              >
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Nova Pessoa
              </Button>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-max">
                <table className="w-full border-collapse border border-border bg-card rounded-lg">
                  <thead>
                    <tr className="bg-muted">
                      <th className="border border-border p-4 text-left font-bold text-foreground min-w-[250px]">
                        Jogos
                      </th>
                      {people.map((person) => (
                        <th key={person.id} className="border border-border p-2 text-center font-bold text-foreground min-w-[180px]" colSpan={3}>
                          <div className="flex items-center justify-center gap-2">
                            {person.name}
                            <Button
                              onClick={() => deletePerson(person.id)}
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </th>
                      ))}
                    </tr>
                    <tr className="bg-muted/50">
                      <th className="border border-border p-2"></th>
                      {people.map((person) => (
                        <React.Fragment key={person.id}>
                          <th className="border border-border p-2 text-center text-sm font-medium text-muted-foreground min-w-[60px]">
                            Jogado?
                          </th>
                          <th className="border border-border p-2 text-center text-sm font-medium text-muted-foreground min-w-[80px]">
                            Nota
                          </th>
                          <th className="border border-border p-2 text-center text-sm font-medium text-muted-foreground min-w-[40px]">

                          </th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {games.map((game) => (
                      <tr key={game.id} className="hover:bg-muted/20 transition-colors">
                        <td className="border border-border p-3">
                          <div className="flex items-center gap-2">
                            <Input
                              value={game.name}
                              onChange={(e) => updateGameName(game.id, e.target.value)}
                              placeholder="Nome do jogo..."
                              className="border-input bg-background text-foreground flex-1"
                            />
                            <Button
                              onClick={() => deleteGame(game.id)}
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                        {people.map((person) => {
                          const review = getReview(game.id, person.id);
                          const isOwner = currentUser && currentUser.id === person.id;
                          return (
                            <React.Fragment key={person.id}>
                              <td className="border border-border p-3 text-center">
                                <div className="flex justify-center">
                                  <Checkbox
                                    checked={review.played}
                                    onCheckedChange={(checked) =>
                                      updateReview(game.id, person.id, 'played', Boolean(checked))
                                    }
                                    className="data-[state=checked]:bg-gaming-success data-[state=checked]:border-gaming-success"
                                    disabled={!isOwner}
                                  />
                                </div>
                              </td>
                              <td className="border border-border p-2">
                                <Input
                                  value={review.rating.toString()}
                                  onChange={(e) =>
                                    updateReview(game.id, person.id, 'rating', e.target.value)
                                  }
                                  className="text-center border-input bg-background text-foreground text-sm"
                                  placeholder="0"
                                  type="number"
                                  min="0"
                                  max="10"
                                  disabled={!isOwner}
                                />
                              </td>
                              <td className="border border-border p-2">
                              </td>
                            </React.Fragment>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {games.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Gamepad2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Nenhum jogo adicionado ainda. Clique em "Adicionar Novo Jogo" para começar!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default GameScorecard;