/** Every entry was looked up on the date in VERIFIED. No entry may be added without checking the source. */
export const VERIFIED = '2026-12-31';
export interface Ref { authors: string; year: number; title: string; venue: string; url: string; doi?: string }
const doi = (d: string) => ({ doi: d, url: `https://doi.org/${d}` });
export const REFS: Record<string, Ref> = {
  laskar1993: { authors: 'Laskar, J., Joutel, F. & Robutel, P.', year: 1993, title: "Stabilization of the Earth's obliquity by the Moon", venue: 'Nature 361, 615–617', ...doi('10.1038/361615a0') },
  lissauer2012: { authors: 'Lissauer, J. J., Barnes, J. W. & Chambers, J. E.', year: 2012, title: 'Obliquity variations of a moonless Earth', venue: 'Icarus, pp. 77–87', url: 'https://manuscript.isc.ac/Inventory/10/2378635.htm' },
  noaaTides: { authors: 'NOAA National Ocean Service', year: 2026, title: 'Tides and Water Levels: What Causes Tides?', venue: 'oceanservice.noaa.gov', url: 'https://oceanservice.noaa.gov/education/tutorial_tides/tides02_cause.html' },
  klein2007: { authors: 'Klein, A.-M. et al.', year: 2007, title: 'Importance of pollinators in changing landscapes for world crops', venue: 'Proc. R. Soc. B 274, 303–313', ...doi('10.1098/rspb.2006.3721') },
  xie2013: { authors: 'Xie, L. et al.', year: 2013, title: 'Sleep drives metabolite clearance from the adult brain', venue: 'Science 342, 373–377', ...doi('10.1126/science.1241224') },
  leiner2009: { authors: 'Leiner, B. M. et al.', year: 2009, title: 'A brief history of the internet', venue: 'ACM SIGCOMM Comput. Commun. Rev. 39(5), 22–31', ...doi('10.1145/1629607.1629613') },
  bowles2011: { authors: 'Bowles, S.', year: 2011, title: 'Cultivation of cereals by the first farmers was not more productive than foraging', venue: 'PNAS 108(12), 4760–4765', ...doi('10.1073/pnas.1010733108') },
  schmandt1996: { authors: 'Schmandt-Besserat, D.', year: 1996, title: 'How Writing Came About', venue: 'University of Texas Press', url: 'https://sites.utexas.edu/dsb/tokens/from-accounting-to-writing/' },
  humphrey1985: { authors: 'Humphrey, C.', year: 1985, title: 'Barter and Economic Disintegration', venue: 'Man (N.S.) 20(1), 48–72', url: 'https://www.jstor.org/stable/2802221' },
  mactutorZero: { authors: "O'Connor, J. J. & Robertson, E. F.", year: 2000, title: 'A history of Zero', venue: 'MacTutor, University of St Andrews', url: 'https://mathshistory.st-andrews.ac.uk/HistTopics/Zero/' },
  jensen2007: { authors: 'Jensen, R.', year: 2007, title: 'The Digital Provide: Information (Technology), Market Performance, and Welfare in the South Indian Fisheries Sector', venue: 'Q. J. Econ. 122(3), 879–924', ...doi('10.1162/qjec.122.3.879') },
  blackout2004: { authors: 'U.S.–Canada Power System Outage Task Force', year: 2004, title: 'Final Report on the August 14, 2003 Blackout in the United States and Canada: Causes and Recommendations', venue: 'U.S. Department of Energy', url: 'https://www.energy.gov/sites/prod/files/oeprod/DocumentsandMedia/BlackoutFinal-Web.pdf' },
};
