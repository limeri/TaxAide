import { isThirteenOrYounger } from '../model/ages';
import { Citizenship, DependentCitizenship, NO, Relationship, YES } from '../model/choices';
import type { FactId } from '../model/factCatalog';
import { livedOverHalfYear } from '../model/residency';
import { Who, type Adult } from './householdFacts';
import type { HouseholdReader } from './householdReader';
import {
  childFilesJointly, childMarried, childPassesOtherTests, couldClaim, grandparentAgiHighest, hasOtherParent, inParentsCustody,
  isNoncustodial, livedLongerWith, monthsWith, parentFilesJointly, parentIsQualifyingChildForEic, parentsSeparated,
  type Claimant, type ClaimContext,
} from './householdRules';

/**
 * How each claim answers the charts' questions from the household's facts: one table per claim, one entry per
 * chart question. An entry throws NeedsHouseholdAnswer when a household fact it reads hasn't been given yet,
 * and that becomes the next question.
 */
export type Translation = (h: HouseholdReader, context: ClaimContext) => string;
export type ClaimTable = Partial<Record<FactId, Translation>>;

/** Turns true and false into the charts' Yes and No; "always" gives the same answer for every household. */
const yesIf = (yes: boolean) => (yes ? YES : NO);
const always = (value: string): Translation => () => value;

/**
 * Builds the answers about one adult as the taxpayer. Questions that only matter to someone who paid for the home
 * (QSS, and head of household with a nonresident spouse) are answered No for anyone else, without asking.
 * @param who - The adult.
 * @returns The translations.
 */
function taxpayer(who: Adult): ClaimTable {
  const ifPaidForHome = (h: HouseholdReader, id: 'SpouseNonresident' | 'SpouseDied') =>
    yesIf(h.value('homeCostPayer') === who && h.yes(`${who}${id}`));
  return {
    tpCitizenship: (h) => (h.yes('allCitizensWithSsn') ? Citizenship.usCitizen : h.value(`${who}Citizenship`)),
    tpHasSsn: (h) => (h.yes('allCitizensWithSsn') ? YES : h.value(`${who}HasSsn`)),
    spouseCitizenship: (h) => (h.yes('allCitizensWithSsn') ? Citizenship.usCitizen : h.value(`${who}SpouseCitizenship`)),
    spouseHasSsn: (h) => (h.yes('allCitizensWithSsn') ? YES : h.value(`${who}SpouseHasSsn`)),
    tpMarried: (h) => h.value(`${who}Married`),
    filingJointly: (h) => h.value(`${who}FilesJointly`),
    livedApartFromSpouse: (h) => h.value(`${who}SpouseApart`),
    separationAgreement: (h) => h.value(`${who}SeparationAgreement`),
    spouseNonresidentAlien: (h) => ifPaidForHome(h, 'SpouseNonresident'),
    spouseDiedRecently: (h) => ifPaidForHome(h, 'SpouseDied'),
    paidOverHalfHomeCost: (h) => yesIf(h.value('homeCostPayer') === who),
  };
}

const GRANDPARENT: ClaimTable = {
  ...taxpayer('grandparent'),
  tpCanBeClaimed: (h) => h.value('grandparentCanBeClaimed'),
  tpIsQualifyingChildOfAnother: always(NO),
};

const PARENT: ClaimTable = {
  ...taxpayer('parent'),
  tpCanBeClaimed: (_, c) => yesIf(c.parentIsDependent),
  tpIsQualifyingChildOfAnother: (h, c) => yesIf(parentIsQualifyingChildForEic(h, c.parentIsDependent)),
};

/** The other parent's own tax facts aren't asked, so only whether they can claim the child is used from their claim. */
const OTHER_PARENT: ClaimTable = {
  tpCitizenship: always(Citizenship.usCitizen),
  tpHasSsn: always(YES),
  tpMarried: always(NO),
  spouseDiedRecently: always(NO),
  tpCanBeClaimed: always(NO),
  tpIsQualifyingChildOfAnother: always(NO),
  paidOverHalfHomeCost: always(NO),
};

/**
 * Checks whether one claimant gave over half the child's support. For a noncustodial parent, support from both
 * parents counts (Chart 2, footnote 3).
 * @param h - The household's answers.
 * @param who - The claimant.
 * @returns True when they did.
 * @throws {NeedsHouseholdAnswer} When an answer it needs hasn't been given yet.
 */
function gaveChildSupport(h: HouseholdReader, who: Claimant): boolean {
  const supporter = h.value('childSupporter');
  if (who === 'grandparent') return supporter === Who.grandparent;
  if (supporter !== Who.parents) return false;
  return !hasOtherParent(h) || isNoncustodial(h, who) || h.value('parentSupportedMost') === who;
}

/**
 * Builds the answers about the child as one claimant's dependent.
 * @param who - The claimant.
 * @returns The translations.
 */
function childOf(who: Claimant): ClaimTable {
  const rivals = (['parent', 'other', 'grandparent'] as const).filter((rival) => rival !== who);
  return {
    depCitizenship: (h) => (h.yes('allCitizensWithSsn') ? DependentCitizenship.usCitizen : h.value('childCitizenship')),
    depHasSsn: (h) => (h.yes('allCitizensWithSsn') ? YES : h.value('childHasSsn')),
    adopting: always(NO),
    relationship: always(who === 'grandparent' ? Relationship.grandchild : Relationship.child),
    depAge: (h) => h.value('childAge'),
    fullTimeStudent: (h) => h.value('childStudent'),
    disabled: (h) => h.value('childDisabled'),
    fiveTests: (h) => yesIf(livedOverHalfYear(monthsWith(h, who)) && childPassesOtherTests(h)),
    monthsWithYou: (h) => monthsWith(h, who),
    depMarried: (h) => yesIf(childMarried(h)),
    depFilesJointly: (h) => yesIf(childFilesJointly(h)),
    // Whoever is taken to claim the child counts as a rival, even one who would not otherwise have to file.
    qualifyingChildOfAnother: (h, c) => yesIf(c.chosen !== who || rivals.some((rival) => couldClaim(h, rival, c.chosen))),
    otherClaimantIsParent: (h, c) => yesIf((c.chosen !== who && c.chosen !== 'grandparent') ||
      rivals.some((rival) => rival !== 'grandparent' && couldClaim(h, rival, c.chosen))),
    tiebreakerWinnerAgreed: (_, c) => yesIf(c.chosen === who),
    letSomeoneElseClaim: (_, c) => yesIf(c.chosen !== who),
    // Box 29 leaves out a written separation agreement, and box 41 includes it. Both use box 41's wording here, as the
    // tax law does, so two people can't both claim the child when a Form 8332 was signed.
    parentsLivedApart: (h) => yesIf(parentsSeparated(h)),
    parentsSeparated: (h) => yesIf(parentsSeparated(h)),
    parentsFileSeparately: (h) => yesIf(hasOtherParent(h)),
    inParentsCustody: (h) => yesIf(inParentsCustody(h)),
    parentsGaveOverHalfSupport: (h) => yesIf(h.value('childSupporter') === Who.parents),
    parentsGaveHalfSupport: (h) => yesIf(h.value('childSupporter') === Who.parents),
    depGaveOverHalfOwnSupport: (h) => yesIf(h.value('childSupporter') === Who.self),
    youGaveOverHalfSupport: (h) => yesIf(gaveChildSupport(h, who)),
    multipleSupportAgreement: (h) => yesIf(h.value('childSupporter') === Who.neither && h.value('childSupportAgreement') === who),
    incomeUnderLimit: (h) => h.value('childIncomeUnderLimit'),
    incomeUnderLimitWithoutWorkshop: (h) => h.value('childIncomeWithoutWorkshop'),
    ableToCareForSelf: (h) => h.value('childAbleToCare'),
    drugConviction: (h) => yesIf(!isThirteenOrYounger(h.value('childAge')) && h.yes('childDrugConviction')),
  };
}

/**
 * Builds the answers that only a parent of the child is asked: the tiebreaker between parents, and Form 8332.
 * A decree that lets the noncustodial parent claim is part of the one Form 8332 question.
 * @param who - The parent, or the other parent.
 * @returns The translations.
 */
function asParent(who: 'parent' | 'other'): ClaimTable {
  return {
    livedLongerWith: (h) => {
      const longer = livedLongerWith(h);
      return longer === Who.same ? 'same' : longer === who ? 'withYou' : 'withOtherParent';
    },
    agiHigherThanOtherParent: (h) => yesIf(h.yes('parentAgiAboveOther') === (who === 'parent')),
    noncustodialParent: (h) => yesIf(isNoncustodial(h, who)),
    noncustodialHasRelease: (h) => yesIf(!isNoncustodial(h, who) && h.yes('releaseSigned')),
    decreeLetsYouClaim: always(NO),
    hasForm8332: (h) => h.value('releaseSigned'),
  };
}

/** The grandparent claims the parent. */
export const GRANDPARENT_CLAIMS_PARENT: ClaimTable = {
  ...GRANDPARENT,
  depCitizenship: (h) => {
    if (h.yes('allCitizensWithSsn')) return DependentCitizenship.usCitizen;
    const citizenship = h.value('parentCitizenship');
    return citizenship === Citizenship.nonresidentAlien ? DependentCitizenship.none : citizenship;
  },
  depHasSsn: PARENT.tpHasSsn,
  adopting: always(NO),
  relationship: (h) => h.value('parentRelationship'),
  depAge: (h) => h.value('parentAge'),
  fullTimeStudent: (h) => h.value('parentStudent'),
  disabled: (h) => h.value('parentDisabled'),
  fiveTests: always(NO),
  monthsWithYou: (h) => h.value('parentMonthsWithGrandparent'),
  depMarried: (h) => h.value('parentMarried'),
  depFilesJointly: (h) => yesIf(parentFilesJointly(h)),
  qualifyingChildOfAnother: always(NO),
  parentsLivedApart: always(NO),
  olderThanYou: always(NO),
  depGaveOverHalfOwnSupport: (h) => yesIf(h.value('parentSupporter') === Who.self),
  youGaveOverHalfSupport: (h) => yesIf(h.value('parentSupporter') === Who.grandparent),
  multipleSupportAgreement: (h) => yesIf(h.value('parentSupporter') === Who.neither && h.yes('parentSupportAgreement')),
  incomeUnderLimit: (h) => h.value('parentIncomeUnderLimit'),
  incomeUnderLimitWithoutWorkshop: (h) => h.value('parentIncomeWithoutWorkshop'),
  ableToCareForSelf: (h) => h.value('parentAbleToCare'),
  drugConviction: (h) => h.value('parentDrugConviction'),
  noncustodialParent: always(NO),
  noncustodialParentClaims: always(NO),
};

/** The grandparent claims the child. */
export const GRANDPARENT_CLAIMS_CHILD: ClaimTable = {
  ...GRANDPARENT,
  ...childOf('grandparent'),
  agiHighest: (h) => yesIf(grandparentAgiHighest(h)),
  noncustodialHasRelease: (h) => h.value('releaseSigned'),
  noncustodialParentClaims: (h) => yesIf(parentsSeparated(h) && h.yes('releaseSigned')),
};

/** The parent claims the child. */
export const PARENT_CLAIMS_CHILD: ClaimTable = { ...PARENT, ...childOf('parent'), ...asParent('parent') };

/** The other parent claims the child. */
export const OTHER_PARENT_CLAIMS_CHILD: ClaimTable = { ...OTHER_PARENT, ...childOf('other'), ...asParent('other') };
