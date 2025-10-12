const results = [
  {
    id: 1,
    title:
      'Motie van de leden Boswijk en Krul over altijd een substantiële vorm van menselijke controle bij contentmoderatie',
    result: 'Aangenomen',
    date: '2024-01-01',
    totalVotes: 100,
    forVotes: 50,
    againstVotes: 50,
    abstainVotes: 0,
    presentVotes: 0,
    absentVotes: 0,
    quorum: 50,
    againstPartyPlan: true,
  },
]

export function VoteResultList() {
  return (
    <div>
      <h1>Vote Result List</h1>
      <ul>
        {results.map((result) => (
          <li key={result.id}>
            <h2>{result.title}</h2>
            <p>{result.result}</p>
            <p>{result.date}</p>
            <p>Aangeven hoeveel partijen tegen hun standpunt hebben gestemd</p>
            <p>{result.againstPartyPlan}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
